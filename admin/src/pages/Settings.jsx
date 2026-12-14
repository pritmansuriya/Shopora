
import { useState } from "react";
import {
    Store,
    ShieldCheck,
    Bell,
    Save,
    CircleCheck,
    Globe2,
    Mail,
    Phone,
    KeyRound,
} from "lucide-react";
import toast from "react-hot-toast";

const Settings = () => {
    const [store, setStore] = useState({
        storeName: "Shopora",
        email: "",
        phone: "",
        currency: "INR",
        country: "India",
    });

    const [notifications, setNotifications] = useState({
        orders: true,
        customers: true,
        products: false,
    });

    const handleStoreChange = (e) => {
        setStore((previous) => ({
            ...previous,
            [e.target.name]: e.target.value,
        }));
    };

    const handleSave = (e) => {
        e.preventDefault();

        toast.success("Settings saved for this session.");
    };

    const notificationOptions = [
        ["orders", "Order updates", "New orders and order changes."],
        ["customers", "Customer activity", "New customer registrations."],
        ["products", "Product updates", "Stock and catalogue changes."],
    ];

    const enabledNotifications = Object.values(notifications).filter(Boolean).length;

    return (
        <div className="settings-page">
            <style>{`
                .settings-page {
                    width: 100%;
                    min-height: 100vh;
                    padding: 28px;
                    background: #f5f6fc;
                    color: #1e293b;
                    box-sizing: border-box;
                    font-family: Inter, system-ui, sans-serif;
                }

                .settings-page *,
                .settings-page *::before,
                .settings-page *::after {
                    box-sizing: border-box;
                }

                .settings-header {
                    display: flex;
                    align-items: flex-end;
                    justify-content: space-between;
                    gap: 20px;
                    margin-bottom: 26px;
                }

                .settings-breadcrumb {
                    margin-bottom: 10px;
                    color: #94a3b8;
                    font-size: 13px;
                }

                .settings-breadcrumb span {
                    margin: 0 8px;
                    color: #c4b5fd;
                }

                .settings-header h1 {
                    margin: 0;
                    color: #172033;
                    font-size: 28px;
                    font-weight: 800;
                }

                .settings-header p {
                    margin: 8px 0 0;
                    color: #8993a7;
                    font-size: 14px;
                }

                .settings-save {
                    display: inline-flex;
                    min-height: 43px;
                    align-items: center;
                    justify-content: center;
                    gap: 9px;
                    padding: 0 17px;
                    border: 0;
                    border-radius: 10px;
                    background: #7139d6;
                    color: white;
                    font-size: 13px;
                    font-weight: 700;
                    cursor: pointer;
                }

                .settings-save:hover {
                    background: #5f2dbb;
                }

                .settings-save:focus-visible,
                .settings-page a:focus-visible,
                .settings-switch:focus-visible {
                    outline: 2px solid #7139d6;
                    outline-offset: 3px;
                }

                .settings-stats {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 17px;
                    margin-bottom: 25px;
                }

                .settings-stat {
                    display: flex;
                    min-width: 0;
                    align-items: flex-start;
                    gap: 13px;
                    padding: 19px 16px;
                    border: 1px solid #edf0f6;
                    border-radius: 15px;
                    background: white;
                    box-shadow: 0 4px 15px rgba(35, 27, 70, 0.035);
                }

                .settings-stat-icon {
                    display: grid;
                    width: 43px;
                    height: 43px;
                    flex: 0 0 43px;
                    place-items: center;
                    border-radius: 12px;
                }

                .settings-stat-icon.purple { background: #f0eaff; color: #7139d6; }
                .settings-stat-icon.blue { background: #e9f3ff; color: #3182ce; }
                .settings-stat-icon.green { background: #e6f9ef; color: #15945c; }

                .settings-stat-copy {
                    min-width: 0;
                }

                .settings-stat-copy p {
                    margin: 1px 0 7px;
                    color: #8490a5;
                    font-size: 12px;
                    font-weight: 600;
                }

                .settings-stat-copy h2 {
                    overflow-wrap: anywhere;
                    margin: 0 0 6px;
                    color: #202a40;
                    font-size: 20px;
                    font-weight: 800;
                }

                .settings-stat-copy span {
                    color: #a0a9b8;
                    font-size: 10px;
                }

                .settings-container {
                    overflow: hidden;
                    border: 1px solid #edf0f6;
                    border-radius: 16px;
                    background: white;
                    box-shadow: 0 5px 20px rgba(35, 27, 70, 0.035);
                }

                .settings-container-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 15px;
                    padding: 23px 24px;
                    border-bottom: 1px solid #f0f1f6;
                }

                .settings-container-header h2 {
                    margin: 0;
                    color: #202a40;
                    font-size: 18px;
                    font-weight: 800;
                }

                .settings-container-header p {
                    margin: 6px 0 0;
                    color: #9aa3b3;
                    font-size: 12px;
                }

                .settings-count {
                    padding: 8px 13px;
                    border-radius: 8px;
                    background: #f1ecff;
                    color: #6d35c9;
                    font-size: 12px;
                    font-weight: 800;
                    white-space: nowrap;
                }

                .settings-layout {
                    display: grid;
                    grid-template-columns: minmax(0, 1fr) 300px;
                }

                .settings-main {
                    min-width: 0;
                    padding: 0 24px 24px;
                }

                .settings-nav {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 7px;
                    padding: 16px 0;
                    border-bottom: 1px solid #f0f1f6;
                }

                .settings-nav a {
                    display: inline-flex;
                    min-height: 36px;
                    align-items: center;
                    gap: 8px;
                    padding: 0 12px;
                    border: 1px solid #e8eaf1;
                    border-radius: 8px;
                    color: #64748b;
                    font-size: 12px;
                    font-weight: 700;
                    text-decoration: none;
                }

                .settings-nav a:hover {
                    border-color: #d7c8fa;
                    background: #f7f3ff;
                    color: #6d35c9;
                }

                .settings-section {
                    padding: 23px 0;
                    border-bottom: 1px solid #f0f1f6;
                    scroll-margin-top: 20px;
                }

                .settings-section:last-child {
                    border-bottom: 0;
                }

                .settings-section-heading {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    margin-bottom: 20px;
                }

                .settings-section-icon {
                    display: grid;
                    width: 38px;
                    height: 38px;
                    flex: 0 0 38px;
                    place-items: center;
                    border-radius: 10px;
                    background: #f0eaff;
                    color: #7139d6;
                }

                .settings-section-heading h3 {
                    margin: 0;
                    color: #202a40;
                    font-size: 16px;
                    font-weight: 800;
                }

                .settings-section-heading p {
                    margin: 5px 0 0;
                    color: #8993a7;
                    font-size: 12px;
                }

                .settings-fields {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 18px 20px;
                }

                .settings-field {
                    display: block;
                    min-width: 0;
                    color: #475569;
                    font-size: 12px;
                    font-weight: 700;
                }

                .settings-field.wide {
                    grid-column: 1 / -1;
                }

                .settings-input-wrap {
                    position: relative;
                    display: block;
                    margin-top: 8px;
                }

                .settings-input-wrap > svg {
                    position: absolute;
                    top: 50%;
                    left: 13px;
                    color: #9aa3b3;
                    transform: translateY(-50%);
                    pointer-events: none;
                }

                .settings-input {
                    width: 100%;
                    min-height: 43px;
                    padding: 0 13px;
                    border: 1px solid #e2e6ef;
                    border-radius: 9px;
                    background: white;
                    color: #263248;
                    font: inherit;
                    font-size: 13px;
                    font-weight: 500;
                    outline: none;
                }

                .settings-input.with-icon {
                    padding-left: 39px;
                }

                .settings-input:focus {
                    border-color: #9b75e8;
                    box-shadow: 0 0 0 3px rgba(113, 57, 214, 0.1);
                }

                .settings-notification {
                    display: flex;
                    min-height: 68px;
                    align-items: center;
                    justify-content: space-between;
                    gap: 16px;
                    border-bottom: 1px solid #f0f1f6;
                }

                .settings-notification:last-child {
                    border-bottom: 0;
                }

                .settings-notification strong {
                    color: #334155;
                    font-size: 13px;
                }

                .settings-notification p {
                    margin: 4px 0 0;
                    color: #94a3b8;
                    font-size: 11px;
                }

                .settings-switch {
                    position: relative;
                    width: 42px;
                    height: 24px;
                    flex: 0 0 42px;
                    border: 0;
                    border-radius: 20px;
                    cursor: pointer;
                    transition: background 0.2s;
                }

                .settings-switch[aria-checked="true"] { background: #7139d6; }
                .settings-switch[aria-checked="false"] { background: #cbd5e1; }

                .settings-switch span {
                    position: absolute;
                    top: 3px;
                    left: 3px;
                    width: 18px;
                    height: 18px;
                    border-radius: 50%;
                    background: white;
                    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.2);
                    transition: transform 0.2s;
                }

                .settings-switch[aria-checked="true"] span { transform: translateX(18px); }

                .settings-aside {
                    padding: 24px 20px;
                    border-left: 1px solid #f0f1f6;
                    background: #fcfcfe;
                }

                .settings-aside-section {
                    padding: 0 0 20px;
                    margin-bottom: 20px;
                    border-bottom: 1px solid #eceef4;
                    scroll-margin-top: 20px;
                }

                .settings-aside-section:last-of-type {
                    padding-bottom: 0;
                    margin-bottom: 16px;
                    border-bottom: 0;
                }

                .settings-aside-section h3 {
                    margin: 0 0 14px;
                    color: #202a40;
                    font-size: 14px;
                    font-weight: 800;
                }

                .settings-summary-row {
                    display: flex;
                    justify-content: space-between;
                    gap: 12px;
                    padding: 10px 0;
                    border-bottom: 1px solid #f0f1f6;
                    font-size: 12px;
                }

                .settings-summary-row:last-child { border-bottom: 0; }
                .settings-summary-row span { color: #8993a7; }
                .settings-summary-row strong { color: #334155; text-align: right; overflow-wrap: anywhere; }

                .settings-protected {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    color: #12835a;
                    font-size: 13px;
                    font-weight: 700;
                }

                .settings-security-copy,
                .settings-note {
                    color: #8993a7;
                    font-size: 11px;
                    line-height: 1.6;
                }

                .settings-security-copy { margin: 10px 0 0; }
                .settings-password-note { display: flex; gap: 9px; padding-top: 14px; margin-top: 14px; border-top: 1px solid #f0f1f6; }
                .settings-password-note svg { flex: 0 0 16px; color: #94a3b8; }
                .settings-password-note p { margin: 0; color: #8993a7; font-size: 11px; line-height: 1.6; }
                .settings-note { margin: 0; }

                @media (max-width: 1200px) {
                    .settings-layout { grid-template-columns: minmax(0, 1fr) 270px; }
                }

                @media (max-width: 900px) {
                    .settings-layout { grid-template-columns: 1fr; }
                    .settings-aside { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; border-top: 1px solid #f0f1f6; border-left: 0; }
                    .settings-aside-section { margin: 0; }
                    .settings-aside-section:last-of-type { margin: 0; }
                    .settings-note { grid-column: 1 / -1; }
                }

                @media (max-width: 800px) {
                    .settings-page { padding: 18px 13px; }
                    .settings-header h1 { font-size: 22px; }
                    .settings-stats { gap: 10px; }
                    .settings-stat { gap: 9px; padding: 13px 10px; }
                    .settings-stat-icon { width: 35px; height: 35px; flex-basis: 35px; }
                    .settings-stat-copy h2 { font-size: 17px; }
                    .settings-container-header { padding: 17px; }
                    .settings-main { padding: 0 17px 18px; }
                    .settings-aside { padding: 18px 17px; }
                }

                @media (max-width: 560px) {
                    .settings-header { align-items: flex-start; flex-direction: column; }
                    .settings-header h1 { font-size: 20px; }
                    .settings-save { width: 100%; }
                    .settings-stats { grid-template-columns: 1fr; }
                    .settings-fields { grid-template-columns: 1fr; }
                    .settings-field.wide { grid-column: auto; }
                    .settings-aside { grid-template-columns: 1fr; }
                    .settings-count { font-size: 11px; }
                }
            `}</style>

            <header className="settings-header">
                <div>
                    <div className="settings-breadcrumb">Dashboard <span>/</span> Settings</div>
                    <h1>Store Settings</h1>
                    <p>Manage your Shopora store details and administrator preferences.</p>
                </div>

                <button type="submit" form="settings-form" className="settings-save">
                    <Save size={16} /> Save Changes
                </button>
            </header>

            <div className="settings-stats">
                <div className="settings-stat">
                    <div className="settings-stat-icon purple"><Store size={21} /></div>
                    <div className="settings-stat-copy">
                        <p>Store Profile</p>
                        <h2>{store.storeName || "Not Set"}</h2>
                        <span>Storefront identity</span>
                    </div>
                </div>
                <div className="settings-stat">
                    <div className="settings-stat-icon blue"><Globe2 size={21} /></div>
                    <div className="settings-stat-copy">
                        <p>Operating Region</p>
                        <h2>{store.country || "Not Set"}</h2>
                        <span>{store.currency} currency</span>
                    </div>
                </div>
                <div className="settings-stat">
                    <div className="settings-stat-icon green"><Bell size={21} /></div>
                    <div className="settings-stat-copy">
                        <p>Notifications</p>
                        <h2>{enabledNotifications} of 3 Enabled</h2>
                        <span>Activity preferences</span>
                    </div>
                </div>
            </div>

            <div className="settings-container">
                <div className="settings-container-header">
                    <div>
                        <h2>General Settings</h2>
                        <p>View and update your store configuration.</p>
                    </div>
                    <div className="settings-count">3 Sections</div>
                </div>

                <form id="settings-form" onSubmit={handleSave} className="settings-layout">
                    <main className="settings-main">
                        <nav aria-label="Settings sections" className="settings-nav">
                            <a href="#store-information"><Store size={15} /> Store Information</a>
                            <a href="#notifications"><Bell size={15} /> Notifications</a>
                            <a href="#account-security"><ShieldCheck size={15} /> Account Security</a>
                        </nav>

                        <section id="store-information" className="settings-section">
                            <div className="settings-section-heading">
                                <span className="settings-section-icon"><Store size={18} /></span>
                                <div>
                                    <h3>Store Information</h3>
                                    <p>Basic details shown across your Shopora storefront.</p>
                                </div>
                            </div>

                            <div className="settings-fields">
                                <label className="settings-field">
                                    Store Name
                                    <span className="settings-input-wrap">
                                        <input className="settings-input" name="storeName" value={store.storeName} onChange={handleStoreChange} required />
                                    </span>
                                </label>
                                <label className="settings-field">
                                    Store Email
                                    <span className="settings-input-wrap">
                                        <Mail size={16} />
                                        <input className="settings-input with-icon" type="email" name="email" value={store.email} onChange={handleStoreChange} placeholder="store@example.com" />
                                    </span>
                                </label>
                                <label className="settings-field">
                                    Contact Number
                                    <span className="settings-input-wrap">
                                        <Phone size={16} />
                                        <input className="settings-input with-icon" type="tel" name="phone" value={store.phone} onChange={handleStoreChange} placeholder="+91 00000 00000" />
                                    </span>
                                </label>
                                <label className="settings-field">
                                    Currency
                                    <span className="settings-input-wrap">
                                        <select className="settings-input" name="currency" value={store.currency} onChange={handleStoreChange}>
                                            <option value="INR">INR - Indian Rupee</option>
                                            <option value="USD">USD - US Dollar</option>
                                            <option value="EUR">EUR - Euro</option>
                                        </select>
                                    </span>
                                </label>
                                <label className="settings-field wide">
                                    Store Country
                                    <span className="settings-input-wrap">
                                        <Globe2 size={16} />
                                        <input className="settings-input with-icon" name="country" value={store.country} onChange={handleStoreChange} />
                                    </span>
                                </label>
                            </div>
                        </section>

                        <section id="notifications" className="settings-section">
                            <div className="settings-section-heading">
                                <span className="settings-section-icon"><Bell size={18} /></span>
                                <div>
                                    <h3>Notification Preferences</h3>
                                    <p>Select the store activity updates you want to receive.</p>
                                </div>
                            </div>

                            {notificationOptions.map(([key, title, description]) => (
                                <div className="settings-notification" key={key}>
                                    <div>
                                        <strong>{title}</strong>
                                        <p>{description}</p>
                                    </div>
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-label={title}
                                        aria-checked={notifications[key]}
                                        className="settings-switch"
                                        onClick={() => setNotifications((previous) => ({
                                            ...previous,
                                            [key]: !previous[key],
                                        }))}
                                    >
                                        <span />
                                    </button>
                                </div>
                            ))}
                        </section>
                    </main>

                    <aside className="settings-aside">
                        <section className="settings-aside-section">
                            <h3>Store Summary</h3>
                            <div className="settings-summary-row"><span>Store</span><strong>{store.storeName || "Not Set"}</strong></div>
                            <div className="settings-summary-row"><span>Currency</span><strong>{store.currency}</strong></div>
                            <div className="settings-summary-row"><span>Region</span><strong>{store.country || "Not Set"}</strong></div>
                        </section>

                        <section id="account-security" className="settings-aside-section">
                            <h3>Account Security</h3>
                            <div className="settings-protected"><CircleCheck size={17} /> Protected Admin Access</div>
                            <p className="settings-security-copy">Your dashboard is available to authenticated administrators only.</p>
                            <div className="settings-password-note">
                                <KeyRound size={16} />
                                <p>Password changes are not available in this settings page.</p>
                            </div>
                        </section>

                        <p className="settings-note">Settings currently apply to this page session; server-side settings storage is not configured.</p>
                    </aside>
                </form>
            </div>
        </div>
    );
};

export default Settings;
