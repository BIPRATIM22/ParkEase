import { useCallback, useEffect, useMemo, useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import {
  Activity, CarFront, CheckCircle2, CircleParking, Clock3, LayoutDashboard,
  LogOut, Plus, RefreshCw, Search, Settings2, ShieldCheck, X
} from 'lucide-react';
import api, { payParkingRecord } from './api';

const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0));
const dateTime = value => value ? new Date(value).toLocaleString() : '—';

function Shell({ children }) {
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon"><CircleParking size={25}/></div><div><strong>ParkEase</strong><small>Parking manager</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>
        <NavLink to="/" end><LayoutDashboard size={18}/> Dashboard</NavLink>
        <NavLink to="/parking"><CarFront size={18}/> Parking records</NavLink>
        <NavLink to="/slots"><CircleParking size={18}/> Parking slots</NavLink>
      </nav>
      <div className="sidebar-bottom"><div className="secure-icon"><ShieldCheck size={18}/></div><div><strong>Local system</strong><small>MySQL database</small></div><span className="live-dot"/></div>
    </aside>
    <main className="main-area"><header className="topbar"><div><span className="eyebrow">PARKING OPERATIONS</span><h1>Car Parking Management</h1></div><div className="top-status"><span className="live-dot"/> System online</div></header>{children}<footer>ParkEase · College project · React + Node.js + MySQL</footer></main>
  </div>;
}

function useDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    try { const { data } = await api.get('/dashboard'); setStats(data); setError(''); }
    catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  return { stats, error, refresh };
}

function StatCard({ label, value, note, icon: Icon, tone }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={21}/></div><div className="stat-copy"><span>{label}</span><strong>{value ?? '—'}</strong><small>{note}</small></div></article>;
}

function Dashboard() {
  const { stats, error, refresh } = useDashboard();
  const [slots, setSlots] = useState([]);
  const [records, setRecords] = useState([]);
  const [modal, setModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({ vehicle_number: '', vehicle_type: 'car', driver_name: '', phone: '', slot_id: '' });
  const reload = useCallback(async () => {
    await refresh();
    try {
      const [s, r] = await Promise.all([api.get('/slots'), api.get('/parking?status=active')]);
      setSlots(s.data); setRecords(r.data.slice(0, 6));
    } catch (e) { setNotice(e.message); }
  }, [refresh]);
  useEffect(() => { reload(); }, [reload]);
  const availableSlots = useMemo(() => slots.filter(s => s.status === 'available'), [slots]);

  async function checkIn(e) {
    e.preventDefault(); setBusy(true); setNotice('');
    try {
      await api.post('/parking/check-in', { ...form, slot_id: form.slot_id ? Number(form.slot_id) : undefined });
      setNotice('Vehicle checked in successfully.'); setModal(false);
      setForm({ vehicle_number: '', vehicle_type: 'car', driver_name: '', phone: '', slot_id: '' });
      await reload();
    } catch (err) { setNotice(err.message); }
    finally { setBusy(false); }
  }

  async function checkOut(id) {
    if (!window.confirm('Check out this vehicle and calculate its parking fee?')) return;
    try {
      const { data } = await api.post(`/parking/${id}/check-out`);
      setNotice(`Checkout complete for ${data.vehicle_number}. Fee: ${money(data.fee)}`);
      await reload();
    } catch (e) { setNotice(e.message); }
  }
  

  return <div className="page-content">
   <h2>
  {(() => {
    const hour = new Date().getHours();

    if (hour >= 5 && hour < 12) return 'Good morning 🌅';
    if (hour >= 12 && hour < 17) return 'Good afternoon 👋';
    if (hour >= 17 && hour < 21) return 'Good evening 🌆';

    return 'Good night 🌙';
  })()}
</h2>
    {(error || notice) && <div className={`notice ${error ? 'notice-error' : ''}`}><span>{error || notice}</span><button onClick={() => { setNotice(''); }} aria-label="Dismiss"><X size={16}/></button></div>}
    <section className="stats-grid">
      <StatCard label="Total slots" value={stats?.total ?? '—'} note="All registered spaces" icon={CircleParking} tone="blue"/>
      <StatCard label="Available now" value={stats?.available ?? '—'} note="Ready for new vehicles" icon={CheckCircle2} tone="green"/>
      <StatCard label="Currently occupied" value={stats?.occupied ?? '—'} note="Vehicles inside" icon={CarFront} tone="orange"/>
      <StatCard label="Active parking" value={stats?.active ?? '—'} note="Open parking sessions" icon={Activity} tone="purple"/>
    </section>
    <section className="content-grid">
      <article className="panel slots-panel">
        <div className="panel-heading"><div><h3>Parking occupancy</h3><p>Live status of your parking spaces</p></div><NavLink to="/slots" className="text-link">Manage slots →</NavLink></div>
        <div className="occupancy-summary"><div><strong>{stats ? Math.round((Number(stats.occupied || 0) / Math.max(Number(stats.total || 0), 1)) * 100) : 0}%</strong><span>Occupancy rate</span></div><div className="legend"><span><i className="legend-dot available"/> Available</span><span><i className="legend-dot occupied"/> Occupied</span><span><i className="legend-dot maintenance"/> Maintenance</span></div></div>
        <div className="progress-track"><div style={{width:`${stats ? Math.min(100, Number(stats.occupied || 0) / Math.max(Number(stats.total || 0), 1) * 100) : 0}%`}}/></div>
        <div className="slot-mini-grid">{slots.slice(0, 20).map(slot => <div key={slot.id} title={`${slot.slot_number}: ${slot.status}`} className={`slot-mini ${slot.status}`}><CarFront size={15}/><span>{slot.slot_number}</span></div>)}</div>
      </article>
      <article className="panel quick-panel">
        <div className="panel-heading"><div><h3>Quick actions</h3><p>Common parking tasks</p></div></div>
        <button className="quick-action" onClick={() => setModal(true)}><div className="quick-icon qi-blue"><Plus size={19}/></div><div><strong>Register vehicle</strong><small>Check a vehicle into a slot</small></div><span>→</span></button>
        <NavLink to="/parking" className="quick-action"><div className="quick-icon qi-green"><LogOut size={18}/></div><div><strong>Manage check-outs</strong><small>Complete active parking sessions</small></div><span>→</span></NavLink>
        <NavLink to="/slots" className="quick-action"><div className="quick-icon qi-purple"><Settings2 size={18}/></div><div><strong>Manage parking slots</strong><small>Add slots or mark maintenance</small></div><span>→</span></NavLink>
        <div className="revenue-box"><div><span>Completed parking revenue</span><strong>{money(stats?.totalRevenue)}</strong></div><div className="revenue-icon"><Activity size={20}/></div></div>
      </article>
    </section>
    <section className="panel table-panel">
      <div className="panel-heading"><div><h3>Currently parked vehicles</h3><p>Latest active parking sessions</p></div><NavLink to="/parking" className="text-link">View all →</NavLink></div>
      <RecordTable records={records} onCheckOut={checkOut}/>
    </section>
    {modal && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModal(false); }}><div className="modal"><div className="modal-heading"><div><h3>Vehicle check-in</h3><p>Register the vehicle and assign a parking slot.</p></div><button className="icon-button" onClick={() => setModal(false)}><X size={20}/></button></div>
      <form onSubmit={checkIn} className="form-grid">
        <label>Vehicle number *<input required minLength="3" maxLength="20" placeholder="e.g. WB34AB1234" value={form.vehicle_number} onChange={e=>setForm({...form,vehicle_number:e.target.value.toUpperCase()})}/></label>
        <label>Vehicle type *<select value={form.vehicle_type} onChange={e=>setForm({...form,vehicle_type:e.target.value})}><option value="car">Car</option><option value="bike">Bike</option><option value="van">Van</option><option value="other">Other</option></select></label>
        <label>Driver name *<input required minLength="2" maxLength="100" placeholder="Full name" value={form.driver_name} onChange={e=>setForm({...form,driver_name:e.target.value})}/></label>
        <label>Phone number<input maxLength="20" placeholder="Optional" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label>
        <label className="full-field">Parking slot<select value={form.slot_id} onChange={e=>setForm({...form,slot_id:e.target.value})}><option value="">Auto-assign first available slot</option>{availableSlots.map(s=><option key={s.id} value={s.id}>{s.slot_number} · {s.slot_type}</option>)}</select></label>
        <div className="form-hint full-field"><Clock3 size={15}/> Demo rate: ₹30 for the first hour, then ₹20 for each additional started hour.</div>
        <div className="modal-actions full-field"><button type="button" className="btn btn-light" onClick={()=>setModal(false)}>Cancel</button><button className="btn btn-primary" disabled={busy || !availableSlots.length}>{busy?'Saving…':'Confirm check-in'}</button></div>
      </form></div></div>}
  </div>;
}

function RecordTable({ records, onCheckOut }) {
  if (!records.length) return <div className="empty-state"><CarFront size={28}/><strong>No parking records found</strong><span>Checked-in vehicles will appear here.</span></div>;
  return <div className="table-wrap"><table><thead><tr><th>Vehicle</th><th>Driver</th><th>Slot</th><th>Check-in time</th><th>Status</th><th>Action</th></tr></thead><tbody>{records.map(r=><tr key={r.id}><td><strong>{r.vehicle_number}</strong><small className="cell-sub">{r.vehicle_type}</small></td><td>{r.driver_name}</td><td><span className="slot-badge">{r.slot_number}</span></td><td>{dateTime(r.check_in)}</td><td><span className={`status-pill ${r.status}`}>{r.status}</span></td><td><button className="table-action" onClick={()=>onCheckOut(r.id)}><LogOut size={14}/> Check out</button></td></tr>)}</tbody></table></div>;
}

function ParkingRecords() {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const { data } = await api.get('/parking', {
        params: { status, search }
      });

      setRecords(data);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [status, search]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  // Vehicle Check-out
  async function checkOut(id) {
    if (!window.confirm('Check out this vehicle?')) return;

    try {
      const { data } = await api.post(`/parking/${id}/check-out`);

      window.alert(`Checkout complete. Fee: ${money(data.fee)}`);

      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  // Demo Payment
  async function makePayment(id) {
    if (!window.confirm('Confirm demo payment?')) return;

    try {
      const { data } = await payParkingRecord(id);

      window.alert(
        `Payment successful!\nVehicle: ${data.vehicle_number}\nAmount: ${money(data.amount)}`
      );

      await load();
    } catch (e) {
      setError(e.message);
    }
  }
  // Print Parking Receipt
function printReceipt(r) {
  const receiptWindow = window.open('', '_blank', 'width=700,height=800');

  if (!receiptWindow) {
    setError('Please allow pop-ups to print the receipt.');
    return;
  }

  const receipt = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>ParkEase Parking Receipt</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          padding: 30px;
          color: #222;
        }
        .receipt {
          max-width: 550px;
          margin: auto;
          border: 1px solid #ddd;
          padding: 25px;
          border-radius: 10px;
        }
        h1, .center {
          text-align: center;
        }
        .line {
          border-top: 1px dashed #999;
          margin: 18px 0;
        }
        .row {
          display: flex;
          justify-content: space-between;
          margin: 12px 0;
        }
        .total {
          font-size: 20px;
          font-weight: bold;
        }
        @media print {
          button { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="receipt">
        <h1>ParkEase</h1>
        <p class="center">Car Parking Management System</p>
        <div class="line"></div>

        <h3>Parking Receipt</h3>

        <div class="row"><span>Receipt ID</span><strong>#${r.id}</strong></div>
        <div class="row"><span>Vehicle Number</span><strong>${r.vehicle_number}</strong></div>
        <div class="row"><span>Vehicle Type</span><strong>${r.vehicle_type}</strong></div>
        <div class="row"><span>Driver Name</span><strong>${r.driver_name}</strong></div>
        <div class="row"><span>Parking Slot</span><strong>${r.slot_number}</strong></div>
        <div class="row"><span>Check-in</span><strong>${dateTime(r.check_in)}</strong></div>
        <div class="row"><span>Check-out</span><strong>${dateTime(r.check_out)}</strong></div>

        <div class="line"></div>

        <div class="row total"><span>Total Fee</span><strong>${money(r.fee)}</strong></div>
        <div class="row"><span>Payment Status</span><strong>${r.payment_status || 'unpaid'}</strong></div>

        <div class="line"></div>
        <p class="center">Thank you for using ParkEase!</p>

        <div class="center">
          <button onclick="window.print()">Print Receipt</button>
        </div>
      </div>
    </body>
    </html>
  `;

  receiptWindow.document.write(receipt);
  receiptWindow.document.close();
}

  return (
    <div className="page-content">

      <div className="welcome-row">
        <div>
          <h2>Parking records</h2>
          <p>Search vehicles and manage check-in/check-out activity.</p>
        </div>

        <div className="record-count">
          <strong>{records.length}</strong>
          <span>records shown</span>
        </div>
      </div>

      {error && (
        <div className="notice notice-error">
          {error}
        </div>
      )}

      <section className="panel table-panel records-page">

        <div className="filters">

          <label className="search-box">
            <Search size={17} />

            <input
              placeholder="Search vehicle, driver or slot..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </label>

          <select
            value={status}
            onChange={e => setStatus(e.target.value)}
          >
            <option value="all">All records</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
          </select>

          <button
            className="btn btn-light"
            onClick={load}
          >
            <RefreshCw size={15} /> Refresh
          </button>

        </div>

        {loading ? (
          <div className="loading-state">
            Loading records...
          </div>
        ) : !records.length ? (
          <div className="empty-state">
            <Search size={26} />
            <strong>No matching records</strong>
            <span>Try another search or filter.</span>
          </div>
        ) : (

          <div className="table-wrap">

            <table>

              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Driver / phone</th>
                  <th>Slot</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th>Fee</th>
                  <th>Status / action</th>
                </tr>
              </thead>

              <tbody>

                {records.map(r => (
                  <tr key={r.id}>

                    <td>
                      <strong>{r.vehicle_number}</strong>
                      <small className="cell-sub">
                        {r.vehicle_type}
                      </small>
                    </td>

                    <td>
                      {r.driver_name}
                      <small className="cell-sub">
                        {r.phone || 'No phone'}
                      </small>
                    </td>

                    <td>
                      <span className="slot-badge">
                        {r.slot_number}
                      </span>
                    </td>

                    <td>{dateTime(r.check_in)}</td>

                    <td>{dateTime(r.check_out)}</td>

                    <td>
                      {r.fee == null ? '—' : money(r.fee)}
                    </td>

                    <td>

                      <span className={`status-pill ${r.status}`}>
                        {r.status}
                      </span>

                      {r.status === 'active' && (
                        <button
                          className="table-action checkout-inline"
                          onClick={() => checkOut(r.id)}
                        >
                          <LogOut size={13} /> Check out
                        </button>
                      )}

                      {r.status === 'completed' &&
                        (r.payment_status || 'unpaid') === 'unpaid' && (
                          <button
                            className="btn btn-primary"
                            onClick={() => makePayment(r.id)}
                          >
                            Pay Now
                          </button>
                        )}

                      {r.payment_status === 'paid' && (
                        <span className="status-pill completed">
                          Paid
                        </span>
                      )}
                      {r.status === 'completed' && (
  <button
    className="btn btn-light"
    onClick={() => printReceipt(r)}
  >
    Print Receipt
  </button>
)}

                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>
        )}

      </section>

    </div>
  );
}

function SlotsPage() {
  const [slots,setSlots]=useState([]),[error,setError]=useState(''),[notice,setNotice]=useState(''),[newSlot,setNewSlot]=useState({slot_number:'',slot_type:'regular'}),[busy,setBusy]=useState(false);
  const load=useCallback(async()=>{try{const {data}=await api.get('/slots');setSlots(data);setError('');}catch(e){setError(e.message);}},[]);
  useEffect(()=>{load();},[load]);
  async function addSlot(e){e.preventDefault();setBusy(true);setNotice('');try{await api.post('/slots',newSlot);setNewSlot({slot_number:'',slot_type:'regular'});setNotice('Parking slot added.');load();}catch(e){setNotice(e.message);}finally{setBusy(false);}}
  async function changeStatus(slot,status){try{await api.patch(`/slots/${slot.id}/status`,{status});setNotice(`${slot.slot_number} updated.`);load();}catch(e){setNotice(e.message);}}
  const counts={available:slots.filter(s=>s.status==='available').length,occupied:slots.filter(s=>s.status==='occupied').length,maintenance:slots.filter(s=>s.status==='maintenance').length};
  return <div className="page-content"><div className="welcome-row"><div><h2>Parking slots</h2><p>Manage spaces, slot types and maintenance status.</p></div><button className="btn btn-light" onClick={load}><RefreshCw size={16}/> Refresh</button></div>{(error||notice)&&<div className={`notice ${error?'notice-error':''}`}><span>{error||notice}</span><button onClick={()=>{setNotice('');setError('')}}><X size={15}/></button></div>}
    <div className="slot-count-grid"><div className="slot-count"><i className="legend-dot available"/><span>Available</span><strong>{counts.available}</strong></div><div className="slot-count"><i className="legend-dot occupied"/><span>Occupied</span><strong>{counts.occupied}</strong></div><div className="slot-count"><i className="legend-dot maintenance"/><span>Maintenance</span><strong>{counts.maintenance}</strong></div></div>
    <section className="panel add-slot-panel"><div className="panel-heading"><div><h3>Add a parking slot</h3><p>Slot numbers must be unique.</p></div></div><form className="add-slot-form" onSubmit={addSlot}><label>Slot number<input required minLength="2" maxLength="12" placeholder="e.g. D-01" value={newSlot.slot_number} onChange={e=>setNewSlot({...newSlot,slot_number:e.target.value.toUpperCase()})}/></label><label>Slot type<select value={newSlot.slot_type} onChange={e=>setNewSlot({...newSlot,slot_type:e.target.value})}><option value="regular">Regular</option><option value="accessible">Accessible</option><option value="electric">Electric vehicle</option></select></label><button className="btn btn-primary" disabled={busy}><Plus size={16}/> Add slot</button></form></section>
    <section className="panel table-panel"><div className="panel-heading"><div><h3>All parking spaces</h3><p>{slots.length} registered slots</p></div></div><div className="slot-card-grid">{slots.map(s=><article className={`slot-card ${s.status}`} key={s.id}><div className="slot-card-top"><div className="slot-card-icon"><CarFront size={22}/></div><span className={`status-pill ${s.status}`}>{s.status}</span></div><h3>{s.slot_number}</h3><p>{s.slot_type==='electric'?'Electric vehicle':s.slot_type==='accessible'?'Accessible':'Regular'} slot</p><div className="slot-card-bottom">{s.status==='occupied'?<span>In use</span>:<select aria-label={`Set status for ${s.slot_number}`} value={s.status} onChange={e=>changeStatus(s,e.target.value)}><option value="available">Available</option><option value="maintenance">Maintenance</option></select>}<span className="slot-id">#{s.id}</span></div></article>)}</div></section>
  </div>;
}

function App() {
  return <Shell><Routes><Route path="/" element={<Dashboard/>}/><Route path="/parking" element={<ParkingRecords/>}/><Route path="/slots" element={<SlotsPage/>}/></Routes></Shell>;
}

export default App;
