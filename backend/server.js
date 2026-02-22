import express from 'express';
import cors from 'cors';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { LowSync, JSONFileSync } from 'lowdb';
import dotenv from 'dotenv';
import twilio from 'twilio';

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));

// Initialize Lowdb v3 (Synchronous for simplicity)
const file = join(__dirname, 'db.json');
const adapter = new JSONFileSync(file);
const db = new LowSync(adapter);

// Setup initial data if file doesn't exist
db.read();
if (!db.data) {
  db.data = { farmers: [] };
  db.write();
}

const app = express();
app.use(cors());
app.use(express.json());


// --- Twilio Setup ---
const TWILIO_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_PHONE = process.env.TWILIO_PHONE_NUMBER;

const twilioClient = (TWILIO_SID && TWILIO_AUTH && TWILIO_PHONE)
  ? twilio(TWILIO_SID, TWILIO_AUTH)
  : null;


// --- Helper Functions ---

// 1. Simulate and optionally Send Live SMS
const sendSystemSMS = async (phone, message) => {
  console.log(`\n================ SIMULATED SMS ================`);
  console.log(`To: ${phone}`);
  console.log(`Message: ${message}`);
  console.log(`===============================================\n`);

  if (twilioClient) {
    try {
      const response = await twilioClient.messages.create({
        body: message,
        from: TWILIO_PHONE,
        to: phone
      });
      console.log(`[Twilio Success] Live SMS sent! Message SID: ${response.sid}`);
    } catch (err) {
      console.error(`[Twilio Error] Failed to send live SMS to ${phone}. Reason:`, err.message);
    }
  } else {
    console.log(`[Note] Live SMS skipped. Missing Twilio credentials in backend/.env`);
  }
};

// 2. Mock Agricultural Data Engine
const generateAgriData = (location) => {
  // Return dummy data based on randomized tech to simulate real API fetch
  const ph = (Math.random() * (8.5 - 5.5) + 5.5).toFixed(1);
  const nitrogen = Math.floor(Math.random() * (120 - 40) + 40); // kg/ha
  const cropRecommendations = ['Rice', 'Wheat', 'Maize', 'Millet', 'Soybean'];
  const bestCrop = cropRecommendations[Math.floor(Math.random() * cropRecommendations.length)];
  return { ph_level: parseFloat(ph), nitrogen_level: nitrogen, recommended_crop: bestCrop };
}

// --- API Endpoints ---

// Get all farmers
app.get('/api/farmers', (req, res) => {
  try {
    db.read();
    // Sort by descending id (simulate chronological)
    const farmers = [...db.data.farmers].sort((a, b) => b.id - a.id);
    res.json(farmers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Register new farmer
app.post('/api/farmers', async (req, res) => {
  const { name, phone, address, location, land_size, land_unit, crop_type } = req.body;
  if (!name || !phone || !address || !location || !land_size || !crop_type) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  // Fetch mock data based on location
  const agriData = generateAgriData(location);

  try {
    db.read();

    const newId = (db.data.farmers.length > 0) ? Math.max(...db.data.farmers.map(f => f.id)) + 1 : 1;

    const newFarmer = {
      id: newId,
      name,
      phone,
      address,
      location,
      land_size,
      land_unit: land_unit || 'Acres',
      crop_type,
      ph_level: agriData.ph_level,
      nitrogen_level: agriData.nitrogen_level,
      created_at: new Date().toISOString()
    };

    db.data.farmers.push(newFarmer);
    db.write();

    // Send welcome SMS
    await sendSystemSMS(phone, `Welcome ${name}! You are registered for automated Agri-Alerts. Your land in ${location} is active. Predicted Soil pH: ${agriData.ph_level}. Best Crop: ${agriData.recommended_crop}.`);

    res.status(201).json({ id: newId, message: "Farmer registered successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Send Emergency Alert
app.post('/api/alerts/emergency', async (req, res) => {
  const { disasterType, targetLocation, precautionMsg } = req.body;

  try {
    db.read();

    // Find farmers in target location (case-insensitive includes)
    const targetLocLower = targetLocation.toLowerCase();
    const targetFarmers = db.data.farmers.filter(f => f.location.toLowerCase().includes(targetLocLower));

    let sentCount = 0;

    // Process SMS sending asynchronously across all targeted farmers
    const sendPromises = targetFarmers.map(async farmer => {
      const msg = `EMERGENCY ALERT: ${disasterType} reported near ${farmer.location}. Precaution: ${precautionMsg}. Stay safe, ${farmer.name}.`;
      await sendSystemSMS(farmer.phone, msg);
      sentCount++;
    });

    await Promise.all(sendPromises);

    res.json({ message: `Alert sent to ${sentCount} farmers in matching regions`, sentCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Trigger Periodic Updates 
app.post('/api/alerts/periodic', async (req, res) => {
  try {
    db.read();
    const farmers = db.data.farmers;

    const sendPromises = farmers.map(async farmer => {
      // Re-generate slight variations
      const update = generateAgriData(farmer.location);
      const msg = `AGRI-UPDATE: Soil pH: ${update.ph_level}, Nitrogen: ${update.nitrogen_level}, Recommended Crop: ${update.recommended_crop}.`;
      await sendSystemSMS(farmer.phone, msg);
    });

    await Promise.all(sendPromises);
    res.json({ message: `Periodic updates sent to ${farmers.length} farmers.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start server
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
  if (twilioClient) {
    console.log(`[Twilio Integration] LIVE SMS IS ENABLED`);
  } else {
    console.log(`[Twilio Integration] Disabled. Fill out .env to enable LIVE SMS.`);
  }
});
