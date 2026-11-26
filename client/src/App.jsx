import React, { useEffect, useMemo, useState } from "react";
import { GraduationCap, LayoutDashboard, Users, Search, Plus, LogOut, Pencil, Trash2, ChevronLeft, ChevronRight, X, SlidersHorizontal, BookOpen, MapPin, ShieldCheck } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const emptyForm = { name: "", email: "", age: "", marks: "", city: "", department: "" };

async function request(path, { token, ...options } = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options?.headers }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Something went wrong");
  return data;
}

function Auth({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const data = await request(`/auth/${mode}`, { method: "POST", body: JSON.stringify(form) });
      onAuth(data);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return <div className="auth-wrap"><div className="auth-card">
    <div className="brand-mark"><GraduationCap size={25}/></div>
    <p className="eyebrow">STUDENTHUB</p><h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
    <p className="muted">{mode === "login" ? "Sign in to manage student records." : "Register for read-only student access."}</p>
    <form onSubmit={submit} className="auth-form">
      {mode === "register" && <label>Full name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Your name"/></label>}
      <label>Email address<input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com"/></label>
      <label>Password<input required minLength="8" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="At least 8 characters"/></label>
      {error && <div className="alert">{error}</div>}
      <button className="btn primary full" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>
    </form>
    <p className="auth-switch">{mode === "login" ? "New to StudentHub?" : "Already have an account?"} <button onClick={()=>{setMode(mode==="login"?"register":"login");setError("");}}>{mode==="login"?"Create account":"Sign in"}</button></p>
    <p className="secure-note"><ShieldCheck size={14}/> Secure access with encrypted passwords</p>
  </div></div>;
}

function StudentModal({ student, onClose, onSave }) {
  const [form, setForm] = useState(student || emptyForm);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });
  const submit = async e => {
    e.preventDefault(); setBusy(true); setError("");
    try { await onSave({ ...form, age: Number(form.age), marks: Number(form.marks) }); }
    catch(err) { setError(err.message); } finally { setBusy(false); }
  };
  return <div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><section className="modal">
    <div className="modal-head"><div><p className="eyebrow">STUDENT RECORD</p><h2>{student ? "Edit student" : "Add new student"}</h2></div><button className="icon-btn" onClick={onClose}><X/></button></div>
    <form onSubmit={submit} className="form-grid">
      <label className="span2">Full name<input name="name" required value={form.name} onChange={change} placeholder="e.g. Aditi Sharma"/></label>
      <label>Email address<input name="email" type="email" required value={form.email} onChange={change} placeholder="student@email.com"/></label>
      <label>Age<input name="age" type="number" min="1" max="120" required value={form.age} onChange={change} placeholder="20"/></label>
      <label>Marks (%)<input name="marks" type="number" min="0" max="100" required value={form.marks} onChange={change} placeholder="85"/></label>
      <label>City<input name="city" required value={form.city} onChange={change} placeholder="Patna"/></label>
      <label className="span2">Department<input name="department" required value={form.department} onChange={change} placeholder="Computer Science"/></label>
      {error && <div className="alert span2">{error}</div>}
      <div className="modal-actions span2"><button type="button" className="btn secondary" onClick={onClose}>Cancel</button><button className="btn primary" disabled={busy}>{busy?"Saving…":student?"Save changes":"Add student"}</button></div>
    </form>
  </section></div>;
}

export default function App() {
  const [session, setSession] = useState(()=>({token: localStorage.getItem("sh_token"), user: JSON.parse(localStorage.getItem("sh_user")||"null")}));
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({page:1,pages:1,total:0,limit:8});
  const [filters, setFilters] = useState({search:"",city:"",department:"",minMarks:"",minAge:"",maxAge:"",sort:"newest"});
  const [modal, setModal] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const admin = session.user?.role === "admin";

  const authenticate = data => {
    localStorage.setItem("sh_token",data.token); localStorage.setItem("sh_user",JSON.stringify(data.user));
    setSession({token:data.token,user:data.user});
  };
  const logout = () => { localStorage.removeItem("sh_token");localStorage.removeItem("sh_user");setSession({token:null,user:null}); };
  useEffect(()=>{ if(session.token) request("/auth/me",{token:session.token}).then(d=>setSession(s=>({...s,user:d.user}))).catch(logout); },[]);
  useEffect(()=>{
    if(!session.token) return;
    const timer=setTimeout(async()=>{
      setLoading(true);setError("");
      try {
        const params=new URLSearchParams({page:String(pagination.page),limit:String(pagination.limit),...Object.fromEntries(Object.entries(filters).filter(([,v])=>v!==""))});
        const data=await request(`/students?${params}`,{token:session.token});
        setStudents(data.students);setPagination(p=>({...p,...data.pagination}));
      } catch(err){setError(err.message);} finally{setLoading(false);}
    },250);
    return ()=>clearTimeout(timer);
  },[session.token,pagination.page,filters]);
  const stats = useMemo(()=>({total:pagination.total, average:students.length?Math.round(students.reduce((a,s)=>a+s.marks,0)/students.length):0, departments:new Set(students.map(s=>s.department)).size, cities:new Set(students.map(s=>s.city)).size}),[students,pagination.total]);
  const saveStudent = async data => {
    const path=modal?.student?`/students/${modal.student._id}`:"/students";
    await request(path,{token:session.token,method:modal?.student?"PUT":"POST",body:JSON.stringify(data)});
    setModal(null);setPagination(p=>({...p,page:1}));setFilters(f=>({...f}));setNotice(modal?.student?"Student updated successfully":"Student added successfully");
    const params=new URLSearchParams({page:"1",limit:String(pagination.limit),...Object.fromEntries(Object.entries(filters).filter(([,v])=>v!==""))});
    const fresh=await request(`/students?${params}`,{token:session.token});setStudents(fresh.students);setPagination(p=>({...p,...fresh.pagination}));
    setTimeout(()=>setNotice(""),3000);
  };
  const deleteStudent = async id => {
    if(!confirm("Delete this student record? This action cannot be undone.")) return;
    try { await request(`/students/${id}`,{token:session.token,method:"DELETE"});setStudents(s=>s.filter(x=>x._id!==id));setPagination(p=>({...p,total:Math.max(0,p.total-1)}));setNotice("Student record deleted");setTimeout(()=>setNotice(""),3000); }
    catch(err){setError(err.message);}
  };

  if(!session.token || !session.user) return <Auth onAuth={authenticate}/>;
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="logo"><span className="logo-icon"><GraduationCap/></span><span>student<span className="logo-light">hub</span></span></div>
      <p className="nav-caption">WORKSPACE</p>
      <div className="nav-item active"><LayoutDashboard size={18}/> Dashboard</div>
      <div className="nav-item"><Users size={18}/> {admin ? "Students" : "My profile"} <span className="nav-count">{pagination.total}</span></div>
      <div className="sidebar-bottom"><div className="help-card"><BookOpen size={18}/><b>{admin ? "Student records" : "Your student profile"}</b><span>{admin ? "Keep every detail organized in one place." : "View your academic and personal details."}</span></div><div className="profile"><div className="avatar">{session.user.name?.[0]?.toUpperCase()}</div><div className="profile-info"><b>{session.user.name}</b><span>{session.user.role}</span></div><button className="icon-btn logout" title="Log out" onClick={logout}><LogOut size={17}/></button></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="breadcrumb">Workspace</span><span className="crumb-sep">/</span><b>{admin ? "Dashboard" : "My profile"}</b></div><div className="top-user"><span className="status-dot"></span> {admin?"Administrator":"Student access"} <div className="avatar small">{session.user.name?.[0]?.toUpperCase()}</div></div></header>
      <div className="content">
        <div className="page-heading"><div><p className="eyebrow">{admin ? "OVERVIEW" : "STUDENT ACCOUNT"}</p><h1>{admin ? "Student dashboard" : "My student profile"}</h1><p className="muted">{admin ? "Manage and monitor all student records." : "View the student information associated with your account."}</p></div>{admin&&<button className="btn primary" onClick={()=>setModal({student:null})}><Plus size={17}/> Add student</button>}</div>
        {notice&&<div className="success">{notice}</div>}{error&&<div className="alert">{error}</div>}
        <section className="stats-grid">
          <Stat label={admin ? "Total students" : "Student records"} value={stats.total} icon={<Users/>} note={admin ? "Records in directory" : "Your profile"}/>
          <Stat label={admin ? "Average marks" : "Your marks"} value={`${stats.average}%`} icon={<BookOpen/>} note={admin ? "Current page average" : "Academic performance"}/>
          <Stat label="Departments" value={stats.departments} icon={<LayoutDashboard/>} note={admin ? "On current page" : "Your department"}/>
          <Stat label="Cities represented" value={stats.cities} icon={<MapPin/>} note={admin ? "On current page" : "Your city"}/>
        </section>
        <section className="panel">
          <div className="panel-heading"><div><h2>{admin ? "Student directory" : "Your profile details"}</h2><p className="muted">{admin ? "Search, filter and manage student information." : "Only your own student record is displayed here."}</p></div><span className="record-pill">{admin ? `${pagination.total} records` : "My record"}</span></div>
          {admin && <><div className="filters">
            <div className="searchbox"><Search size={17}/><input placeholder="Search name or email…" value={filters.search} onChange={e=>{setFilters({...filters,search:e.target.value});setPagination(p=>({...p,page:1}));}}/></div>
            <input aria-label="City filter" placeholder="City" value={filters.city} onChange={e=>{setFilters({...filters,city:e.target.value});setPagination(p=>({...p,page:1}));}}/>
            <input aria-label="Department filter" placeholder="Department" value={filters.department} onChange={e=>{setFilters({...filters,department:e.target.value});setPagination(p=>({...p,page:1}));}}/>
            <select aria-label="Sort students" value={filters.sort} onChange={e=>setFilters({...filters,sort:e.target.value})}><option value="newest">Newest first</option><option value="marks_desc">Marks: high to low</option><option value="marks_asc">Marks: low to high</option><option value="name_asc">Name: A–Z</option></select>
          </div>
          <details className="advanced"><summary><SlidersHorizontal size={15}/> Advanced filters</summary><div className="advanced-fields"><label>Marks greater than<input type="number" min="0" max="100" value={filters.minMarks} onChange={e=>setFilters({...filters,minMarks:e.target.value})}/></label><label>Minimum age<input type="number" min="1" value={filters.minAge} onChange={e=>setFilters({...filters,minAge:e.target.value})}/></label><label>Maximum age<input type="number" min="1" value={filters.maxAge} onChange={e=>setFilters({...filters,maxAge:e.target.value})}/></label><button className="text-btn" onClick={()=>setFilters({search:"",city:"",department:"",minMarks:"",minAge:"",maxAge:"",sort:"newest"})}>Clear filters</button></div></details></>}
          <div className="table-wrap"><table><thead><tr><th>STUDENT</th><th>AGE</th><th>DEPARTMENT</th><th>CITY</th><th>MARKS</th>{admin&&<th className="right">ACTIONS</th>}</tr></thead><tbody>
            {loading?<tr><td colSpan={admin?6:5} className="empty">Loading student records…</td></tr>:students.length===0?<tr><td colSpan={admin?6:5} className="empty">{admin ? "No students found. Try changing your filters." : "No student profile is linked to this account. Please contact the administrator."}</td></tr>:students.map(s=><tr key={s._id}><td><div className="student-cell"><div className="student-avatar">{s.name[0]?.toUpperCase()}</div><div><b>{s.name}</b><span>{s.email}</span></div></div></td><td>{s.age}</td><td><span className="dept-tag">{s.department}</span></td><td>{s.city}</td><td><div className="marks"><b>{s.marks}%</b><span className="bar"><i style={{width:`${s.marks}%`}}/></span></div></td>{admin&&<td><div className="actions"><button className="icon-btn" title="Edit student" onClick={()=>setModal({student:s})}><Pencil size={16}/></button><button className="icon-btn danger" title="Delete student" onClick={()=>deleteStudent(s._id)}><Trash2 size={16}/></button></div></td>}</tr>)}
          </tbody></table></div>
          {admin && <div className="table-footer"><span>Showing {students.length?((pagination.page-1)*pagination.limit+1):0}–{Math.min(pagination.page*pagination.limit,pagination.total)} of {pagination.total} students</span><div className="pagination"><button className="icon-btn" disabled={pagination.page<=1} onClick={()=>setPagination(p=>({...p,page:p.page-1}))}><ChevronLeft size={17}/></button><span>Page <b>{pagination.page}</b> of {Math.max(1,pagination.pages)}</span><button className="icon-btn" disabled={pagination.page>=pagination.pages} onClick={()=>setPagination(p=>({...p,page:p.page+1}))}><ChevronRight size={17}/></button></div></div>}
        </section>
        <p className="footer-note">StudentHub <span>·</span> Student Management System</p>
      </div>
    </main>
    {modal&&<StudentModal student={modal.student} onClose={()=>setModal(null)} onSave={saveStudent}/>}
  </div>;
}

function Stat({label,value,icon,note}) { return <div className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><strong>{value}</strong><small>{note}</small></div>; }
