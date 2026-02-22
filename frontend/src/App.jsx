import React, { useState, useEffect } from 'react';
import {
    Users,
    MapPin,
    AlertTriangle,
    Leaf,
    CloudRain,
    Thermometer,
    Activity,
    Plus,
    Radio,
    Send,
    CheckCircle2,
    Droplets,
    Wind
} from 'lucide-react';

const API_BASE_URL = 'http://localhost:4000/api';

const DashboardCard = ({ title, value, icon: Icon, colorClass }) => (
    <div className={`dashboard-card ${colorClass}`}>
        <div className="card-header">
            <h3 className="card-title">{title}</h3>
            <Icon className="card-icon" size={24} />
        </div>
        <div className="card-content">
            <p className="card-value">{value}</p>
        </div>
    </div>
);

function App() {
    const [activeTab, setActiveTab] = useState('dashboard');
    const [farmers, setFarmers] = useState([]);
    const [stats, setStats] = useState({
        totalFarmers: 0,
        totalArea: 0,
        recentAlerts: 0
    });

    // State for Registration Form
    const [formData, setFormData] = useState({
        name: '', phone: '', address: '', location: '', land_size: '', land_unit: 'Acres', crop_type: ''
    });
    const [regStatus, setRegStatus] = useState(null);

    // State for Alerts Form
    const [alertData, setAlertData] = useState({
        disasterType: 'Flood', targetLocation: '', precautionMsg: ''
    });
    const [alertStatus, setAlertStatus] = useState(null);

    useEffect(() => {
        fetchFarmers();
    }, [activeTab]); // Refresh when tab changes

    const fetchFarmers = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/farmers`);
            if (response.ok) {
                const data = await response.json();
                setFarmers(data);

                // Summing acreage just as a raw metric representation (disregards unit conversions for simplicity of the UI dashboard)
                const totalArea = data.reduce((sum, f) => sum + parseFloat(f.land_size), 0);
                setStats({
                    totalFarmers: data.length,
                    totalArea: totalArea.toFixed(2),
                    recentAlerts: Math.floor(Math.random() * 5) // Simulated
                });
            }
        } catch (error) {
            console.error("Failed to fetch farmers:", error);
        }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setRegStatus('Submitting...');
        try {
            const res = await fetch(`${API_BASE_URL}/farmers`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...formData, land_size: parseFloat(formData.land_size) })
            });
            if (res.ok) {
                setRegStatus('Success! Farmer registered and SMS sent (or logged to console).');
                setFormData({ name: '', phone: '', address: '', location: '', land_size: '', land_unit: 'Acres', crop_type: '' });
            } else {
                setRegStatus('Registration Failed. Check backend logs.');
            }
        } catch (err) {
            setRegStatus('Error connecting to backend server.');
        }
    }

    const handleSendAlert = async (e) => {
        e.preventDefault();
        setAlertStatus('Sending...');
        try {
            const res = await fetch(`${API_BASE_URL}/alerts/emergency`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(alertData)
            });
            const data = await res.json();
            if (res.ok) {
                setAlertStatus(`Success: ${data.message} via SMS.`);
                setAlertData({ ...alertData, targetLocation: '', precautionMsg: '' });
            }
        } catch (err) {
            setAlertStatus('Failed to send alerts.');
        }
    }


    const renderContent = () => {
        switch (activeTab) {
            case 'dashboard':
                return (
                    <div className="animate-fade-in fade-in-up">
                        <h2 className="section-title">System Overview</h2>
                        <div className="grid-cards">
                            <DashboardCard
                                title="Total Registered Farmers"
                                value={stats.totalFarmers}
                                icon={Users}
                                colorClass="card-primary"
                            />
                            <DashboardCard
                                title="Total Land Value Addressed"
                                value={stats.totalArea}
                                icon={MapPin}
                                colorClass="card-secondary"
                            />
                            <DashboardCard
                                title="Recent Emergency Alerts"
                                value={stats.recentAlerts}
                                icon={AlertTriangle}
                                colorClass="card-warning"
                            />
                            <DashboardCard
                                title="Active Agri-Monitor"
                                value="Online"
                                icon={Radio}
                                colorClass="card-success"
                            />
                        </div>

                        <div className="dashboard-actions mt-8">
                            <h3 className="subsection-title">Quick Actions</h3>
                            <div className="action-buttons">
                                <button onClick={() => setActiveTab('register')} className="btn btn-primary">
                                    <Plus size={18} /> Register New Farmer
                                </button>
                                <button onClick={() => setActiveTab('alerts')} className="btn btn-warning">
                                    <AlertTriangle size={18} /> Send Emergency Alert
                                </button>
                            </div>
                        </div>

                        {/* Dynamic preview list */}
                        <div className="mt-8 styled-table-container">
                            <h3 className="subsection-title">Recent Registrations</h3>
                            <table className="styled-table">
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Location</th>
                                        <th>Crop</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {farmers.slice(0, 3).map(f => (
                                        <tr key={f.id}>
                                            <td>{f.name}</td>
                                            <td>{f.location}</td>
                                            <td>{f.crop_type}</td>
                                            <td><span className="badge badge-success">Monitored</span></td>
                                        </tr>
                                    ))}
                                    {farmers.length === 0 && <tr><td colSpan="4" className="text-center">No farmers registered yet.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );

            case 'register':
                return (
                    <div className="animate-fade-in fade-in-up flex-center">
                        <div className="form-container glass-panel-inner">
                            <h2 className="section-title flex-align gap-2"><Plus className="text-primary" /> Enroll Farmer</h2>
                            <p className="text-muted mb-6">Register a basic farmer to start receiving automated agricultural and disaster SMS alerts.</p>

                            {regStatus && (
                                <div className={`alert ${regStatus.includes('Error') || regStatus.includes('Failed') ? 'alert-danger' : 'alert-success'} mb-4`}>
                                    {regStatus}
                                </div>
                            )}

                            <form onSubmit={handleRegister} className="st-form">
                                <div className="form-group grid-2">
                                    <div>
                                        <label>Full Name</label>
                                        <input type="text" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. John Doe" />
                                    </div>
                                    <div>
                                        <label>Phone Number (Include Country Code)</label>
                                        <input type="tel" required value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} placeholder="e.g. +1234567890" />
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>Residential Address</label>
                                    <input type="text" required value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} placeholder="House/Village Name" />
                                </div>
                                <div className="form-group grid-2">
                                    <div>
                                        <label>Farm Location (City/Region)</label>
                                        <input type="text" required value={formData.location} onChange={e => setFormData({ ...formData, location: e.target.value })} placeholder="e.g. Springfield" />
                                    </div>
                                    <div>
                                        <label>Land Size & Unit</label>
                                        <div className="flex gap-2">
                                            <input type="number" step="0.1" required value={formData.land_size} onChange={e => setFormData({ ...formData, land_size: e.target.value })} placeholder="e.g. 5.5" />
                                            <select className="styled-select" style={{ width: '65%' }} value={formData.land_unit} onChange={e => setFormData({ ...formData, land_unit: e.target.value })}>
                                                <option value="Acres">Acres</option>
                                                <option value="Hectares">Hectares</option>
                                                <option value="Sq Meters">Sq Meters</option>
                                                <option value="Sq Feet">Sq Feet</option>
                                                <option value="Cents">Cents</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>Primary Crop Cultivated</label>
                                    <input type="text" required value={formData.crop_type} onChange={e => setFormData({ ...formData, crop_type: e.target.value })} placeholder="e.g. Wheat, Rice" />
                                </div>

                                <button type="submit" className="btn btn-primary w-full mt-4 justify-center">
                                    <CheckCircle2 size={18} /> Register & Initialize Link
                                </button>
                            </form>
                        </div>
                    </div>
                );

            case 'farmers':
                return (
                    <div className="animate-fade-in fade-in-up">
                        <h2 className="section-title flex-align gap-2"><Users className="text-secondary" /> Farmer Database & Monitoring</h2>

                        <div className="styled-table-container">
                            <table className="styled-table">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Farmer</th>
                                        <th>Contact</th>
                                        <th>Farm Info</th>
                                        <th>Soil Health (Live Sim)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {farmers.map(f => (
                                        <tr key={f.id}>
                                            <td>#{f.id}</td>
                                            <td>
                                                <div className="fw-600">{f.name}</div>
                                                <div className="text-sm text-muted">{f.address}</div>
                                            </td>
                                            <td>{f.phone}</td>
                                            <td>
                                                <div>{f.location}</div>
                                                <div className="text-sm badge badge-outline mt-1">{f.land_size} {f.land_unit || 'Acres'} • {f.crop_type}</div>
                                            </td>
                                            <td>
                                                <div className="flex gap-3 text-sm">
                                                    <span className="flex-align gap-1" title="pH Level"><Droplets size={14} className="text-secondary" /> {f.ph_level || 'N/A'}</span>
                                                    <span className="flex-align gap-1" title="Nitrogen"><Wind size={14} className="text-primary" /> {f.nitrogen_level || 'N/A'} kg/ha</span>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {farmers.length === 0 && <tr><td colSpan="5" className="text-center p-8 text-muted">No database entries yet.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );

            case 'alerts':
                return (
                    <div className="animate-fade-in fade-in-up flex-center">
                        <div className="form-container glass-panel-inner border-warning">
                            <div className="alert-header">
                                <AlertTriangle size={32} className="text-warning mb-2 animate-pulse" />
                                <h2 className="section-title m-0">Emergency Broadcast</h2>
                                <p className="text-muted text-sm mt-1">Deploy location-based disaster warnings via direct SMS instantly.</p>
                            </div>

                            {alertStatus && (
                                <div className={`alert ${alertStatus.includes('Failed') ? 'alert-danger' : 'alert-success'} my-4`}>
                                    {alertStatus}
                                </div>
                            )}

                            <form onSubmit={handleSendAlert} className="st-form mt-6">
                                <div className="form-group">
                                    <label>Disaster Type</label>
                                    <select required className="styled-select" value={alertData.disasterType} onChange={e => setAlertData({ ...alertData, disasterType: e.target.value })}>
                                        <option value="Flood">🌊 Flood Warning</option>
                                        <option value="Drought">☀️ Severe Drought</option>
                                        <option value="Storm">🌪️ Cyclone / Storm</option>
                                        <option value="Landslide">⛰️ Landslide Risk</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Target Location (Region/City matching)</label>
                                    <input type="text" required placeholder="Enter location to target farmers..." value={alertData.targetLocation} onChange={e => setAlertData({ ...alertData, targetLocation: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label>Precautions / Instruction Message</label>
                                    <textarea required rows="3" placeholder="e.g. Harvest mature crops immediately and move machinery to higher ground..." value={alertData.precautionMsg} onChange={e => setAlertData({ ...alertData, precautionMsg: e.target.value })}></textarea>
                                </div>

                                <button type="submit" className="btn btn-warning w-full justify-center mt-2 pulse-btn">
                                    <Send size={18} /> Broadcast Alert Now
                                </button>
                            </form>

                            <div className="info-box mt-6 text-sm">
                                <strong>Note:</strong> Check the backend console output to verify message delivery simulation. Ensure your server `.env` contains Twilio credentials to send REAL SMS payload over the air.
                            </div>
                        </div>
                    </div>
                );

            default:
                return <div>Dashboard</div>;
        }
    };

    return (
        <div className="app-container">
            <nav className="glass-nav">
                <div className="nav-brand">
                    <Leaf className="brand-icon" size={28} />
                    <h1>AgriConnect Admin</h1>
                </div>
                <ul className="nav-links">
                    <li>
                        <button
                            className={`nav-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
                            onClick={() => setActiveTab('dashboard')}
                        >
                            Dashboard
                        </button>
                    </li>
                    <li>
                        <button
                            className={`nav-btn ${activeTab === 'register' ? 'active' : ''}`}
                            onClick={() => setActiveTab('register')}
                        >
                            Register Farmer
                        </button>
                    </li>
                    <li>
                        <button
                            className={`nav-btn ${activeTab === 'farmers' ? 'active' : ''}`}
                            onClick={() => setActiveTab('farmers')}
                        >
                            Farmer Database
                        </button>
                    </li>
                    <li>
                        <button
                            className={`nav-btn ${activeTab === 'alerts' ? 'active alert-active' : ''}`}
                            onClick={() => setActiveTab('alerts')}
                        >
                            Disaster Alerts
                        </button>
                    </li>
                </ul>
            </nav>

            <main className="main-content glass-panel relative overflow-hidden">
                {/* Decorative blurred background element */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary opacity-5 rounded-full blur-3xl -z-10 pointer-events-none"></div>
                {renderContent()}
            </main>
        </div>
    );
}

export default App;
