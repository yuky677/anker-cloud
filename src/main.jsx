import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { Cloud, Upload, Image, Music2, Video, FileText, Folder, Search, LogOut, Trash2, Download, Menu, X, HardDrive, ShieldCheck, UserRound, Play, File, RefreshCw } from 'lucide-react';
import './style.css';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;
const BUCKET = 'anker-files';
const fmt = n => n < 1024 ? `${n} B` : n < 1048576 ? `${(n/1024).toFixed(1)} KB` : n < 1073741824 ? `${(n/1048576).toFixed(1)} MB` : `${(n/1073741824).toFixed(2)} GB`;
const kind = f => f.mime_type?.startsWith('image/') ? 'images' : f.mime_type?.startsWith('audio/') ? 'music' : f.mime_type?.startsWith('video/') ? 'videos' : 'documents';

function App() {
  const [session,setSession] = useState(null), [mode,setMode] = useState('login'), [email,setEmail] = useState(''), [password,setPassword] = useState('');
  const [authBusy,setAuthBusy] = useState(false), [message,setMessage] = useState(''), [files,setFiles] = useState([]), [tab,setTab] = useState('all');
  const [search,setSearch] = useState(''), [busy,setBusy] = useState(false), [uploading,setUploading] = useState(false), [mobileNav,setMobileNav] = useState(false);
  const [preview,setPreview] = useState(null);
  const configured = Boolean(supabase);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({data})=>setSession(data.session));
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,s)=>setSession(s));
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => { if(session) loadFiles(); else setFiles([]); }, [session]);
  async function loadFiles() {
    setBusy(true); const {data,error} = await supabase.from('user_files').select('*').order('created_at',{ascending:false});
    if(error) setMessage(error.message); else setFiles(data || []); setBusy(false);
  }
  async function authenticate(e) {
    e.preventDefault(); setMessage(''); setAuthBusy(true);
    const result = mode === 'signup'
      ? await supabase.auth.signUp({email,password})
      : await supabase.auth.signInWithPassword({email,password});
    if(result.error) setMessage(result.error.message);
    else if(mode === 'signup' && !result.data.session) setMessage('Đăng ký thành công. Hãy kiểm tra email để xác nhận tài khoản trước khi đăng nhập.');
    setAuthBusy(false);
  }
  async function logout(){ await supabase.auth.signOut(); setPreview(null); }
  async function uploadFiles(list) {
    if(!list?.length) return;
    setUploading(true); setMessage('');
    for(const file of Array.from(list)) {
      const safeName = file.name.replace(/[^\p{L}\p{N}._() -]/gu,'_');
      const path = `${session.user.id}/${crypto.randomUUID()}-${safeName}`;
      const {error:upErr} = await supabase.storage.from(BUCKET).upload(path,file,{contentType:file.type || 'application/octet-stream',upsert:false});
      if(upErr){setMessage(`Không tải được ${file.name}: ${upErr.message}`); continue;}
      const {error:dbErr} = await supabase.from('user_files').insert({user_id:session.user.id,name:file.name,object_path:path,mime_type:file.type || 'application/octet-stream',size_bytes:file.size});
      if(dbErr){await supabase.storage.from(BUCKET).remove([path]);setMessage(`Không lưu được thông tin ${file.name}: ${dbErr.message}`);}
    }
    await loadFiles(); setUploading(false);
  }
  async function getFileUrl(f) {
    const {data,error} = await supabase.storage.from(BUCKET).createSignedUrl(f.object_path,3600);
    if(error){setMessage(error.message);return null;} return data.signedUrl;
  }
  async function openFile(f) {
    const signed = await getFileUrl(f); if(!signed)return;
    if(f.mime_type?.startsWith('image/') || f.mime_type?.startsWith('audio/') || f.mime_type?.startsWith('video/')) setPreview({...f,url:signed});
    else window.open(signed,'_blank','noopener,noreferrer');
  }
  async function downloadFile(f) {
    const signed = await getFileUrl(f); if(!signed)return;
    const a=document.createElement('a'); a.href=signed; a.download=f.name; a.target='_blank'; document.body.appendChild(a); a.click(); a.remove();
  }
  async function deleteFile(f) {
    if(!confirm(`Xóa "${f.name}" khỏi ANKER?`))return;
    const {error:storageError}=await supabase.storage.from(BUCKET).remove([f.object_path]);
    if(storageError){setMessage(storageError.message);return;}
    const {error}=await supabase.from('user_files').delete().eq('id',f.id);
    if(error)setMessage(error.message); else {setFiles(old=>old.filter(x=>x.id!==f.id));if(preview?.id===f.id)setPreview(null);}
  }
  const filtered = useMemo(()=>files.filter(f=>(tab==='all'||kind(f)===tab)&&f.name.toLowerCase().includes(search.toLowerCase())),[files,tab,search]);
  const total = files.reduce((s,f)=>s+Number(f.size_bytes||0),0);
  const counts = {all:files.length,images:files.filter(f=>kind(f)==='images').length,music:files.filter(f=>kind(f)==='music').length,videos:files.filter(f=>kind(f)==='videos').length,documents:files.filter(f=>kind(f)==='documents').length};
  const nav = [{id:'all',label:'Tất cả tệp',icon:Folder},{id:'images',label:'Hình ảnh',icon:Image},{id:'music',label:'Âm nhạc',icon:Music2},{id:'videos',label:'Video',icon:Video},{id:'documents',label:'Tài liệu',icon:FileText}];

  if(!configured) return <div className="setup"><div className="brand"><Cloud/> ANKER</div><h1>Chào mừng đến với ANKER</h1><p>Website đã sẵn sàng. Cần kết nối dự án Supabase để bật đăng nhập và lưu trữ.</p><div className="setupbox"><b>Bước cấu hình</b><ol><li>Tạo dự án Supabase.</li><li>Chạy nội dung tệp <code>supabase-setup.sql</code> trong SQL Editor.</li><li>Điền URL và anon/publishable key vào biến môi trường Vercel.</li></ol></div></div>;

  if(!session) return <main className="auth"><div className="auth-art"><div className="brand"><Cloud/> ANKER</div><div><span className="eyebrow">YOUR PERSONAL CLOUD</span><h1>Mọi dữ liệu.<br/>Một không gian.</h1><p>Lưu giữ những điều quan trọng, truy cập ở bất cứ đâu.</p></div><div className="art-foot"><ShieldCheck size={17}/> Không gian riêng tư cho từng tài khoản</div></div><div className="auth-panel"><form className="auth-card" onSubmit={authenticate}><div className="mobile-brand brand"><Cloud/> ANKER</div><span className="eyebrow">{mode==='login'?'WELCOME BACK':'JOIN ANKER'}</span><h2>{mode==='login'?'Đăng nhập':'Tạo tài khoản'}</h2><p className="muted">{mode==='login'?'Đăng nhập để truy cập kho lưu trữ của bạn.':'Tạo tài khoản miễn phí để bắt đầu lưu trữ.'}</p><label>Email</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="ban@email.com" required/><label>Mật khẩu</label><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Ít nhất 6 ký tự" minLength="6" required/><button className="primary full" disabled={authBusy}>{authBusy?'Đang xử lý...':mode==='login'?'Đăng nhập':'Đăng ký tài khoản'}</button>{message&&<div className="notice">{message}</div>}<p className="switch">{mode==='login'?'Chưa có tài khoản?':'Đã có tài khoản?'} <button type="button" className="link" onClick={()=>{setMode(mode==='login'?'signup':'login');setMessage('')}}>{mode==='login'?'Đăng ký':'Đăng nhập'}</button></p><small className="muted center">Bằng việc tiếp tục, bạn đồng ý sử dụng ANKER có trách nhiệm.</small></form></div></main>;

  return <div className="app"><aside className={`sidebar ${mobileNav?'show':''}`}><div className="brand"><Cloud/> ANKER <button className="close-nav" onClick={()=>setMobileNav(false)}><X/></button></div><div className="workspace"><div className="avatar"><UserRound/></div><div><b>My workspace</b><small>Cloud Storage</small></div></div><div className="nav-title">THƯ VIỆN</div><nav>{nav.map(n=><button key={n.id} className={`nav-item ${tab===n.id?'active':''}`} onClick={()=>{setTab(n.id);setMobileNav(false);setPreview(null)}}><n.icon size={18}/><span>{n.label}</span><small>{counts[n.id]}</small></button>)}</nav><div className="sidebar-bottom"><div className="storage-card"><div className="storage-head"><HardDrive size={17}/><b>Dung lượng đã dùng</b></div><strong>{fmt(total)}</strong><div className="progress"><i style={{width:`${Math.min(total/1073741824*100,100)}%`}}/></div><small>Tệp tối đa 50 MB mỗi tệp trong bản khởi đầu</small></div><button className="nav-item logout" onClick={logout}><LogOut size={18}/> Đăng xuất</button></div></aside>
  {mobileNav&&<div className="scrim" onClick={()=>setMobileNav(false)}/>}<main className="main"><header className="topbar"><button className="menu-btn" onClick={()=>setMobileNav(true)}><Menu/></button><div className="crumb">Không gian của tôi <span>/</span> <b>{nav.find(n=>n.id===tab)?.label}</b></div><div className="top-user"><span>{session.user.email}</span><div className="avatar small"><UserRound/></div></div></header>
  <section className="content"><div className="welcome"><div><span className="eyebrow">ANKER CLOUD DRIVE</span><h1>{nav.find(n=>n.id===tab)?.label}</h1><p>Quản lý và truy cập dữ liệu của bạn ở mọi nơi.</p></div><label className={`upload-btn ${uploading?'disabled':''}`}><Upload size={18}/>{uploading?'Đang tải lên...':'Tải tệp lên'}<input type="file" multiple hidden disabled={uploading} onChange={e=>{uploadFiles(e.target.files);e.target.value=''}}/></label></div>
  <div className="stats"><div className="stat"><div className="stat-icon blue"><Folder/></div><div><small>Tổng số tệp</small><b>{files.length}</b></div></div><div className="stat"><div className="stat-icon purple"><HardDrive/></div><div><small>Dung lượng sử dụng</small><b>{fmt(total)}</b></div></div><div className="stat"><div className="stat-icon cyan"><ShieldCheck/></div><div><small>Trạng thái</small><b className="secure">Được bảo vệ</b></div></div></div>
  {message&&<div className="notice inline-notice">{message}<button onClick={()=>setMessage('')}>Đóng</button></div>}
  <div className="files-head"><div><h3>Tệp của bạn</h3><small>{filtered.length} mục</small></div><div className="tools"><div className="search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Tìm kiếm tệp..."/></div><button className="icon-btn" onClick={loadFiles} title="Làm mới"><RefreshCw size={17}/></button></div></div>
  <div className="file-list"><div className="file-row file-label"><span>TÊN TỆP</span><span>LOẠI</span><span>KÍCH THƯỚC</span><span>NGÀY TẢI LÊN</span><span></span></div>{busy?<div className="empty"><RefreshCw className="spin"/><p>Đang tải dữ liệu...</p></div>:filtered.length===0?<div className="empty"><div className="empty-icon"><Cloud/></div><b>Chưa có tệp nào</b><p>Tải lên hình ảnh, nhạc, video hoặc tài liệu đầu tiên của bạn.</p><label className="primary upload-empty"> <Upload size={17}/> Chọn tệp<input type="file" multiple hidden onChange={e=>{uploadFiles(e.target.files);e.target.value=''}}/></label></div>:filtered.map(f=>{const Icon=kind(f)==='images'?Image:kind(f)==='music'?Music2:kind(f)==='videos'?Video:File;return <div className="file-row" key={f.id}><button className="file-name" onClick={()=>openFile(f)}><span className="file-icon"><Icon size={19}/></span><span>{f.name}</span></button><span className="type-pill">{kind(f)==='images'?'Hình ảnh':kind(f)==='music'?'Âm nhạc':kind(f)==='videos'?'Video':'Tài liệu'}</span><span className="muted">{fmt(Number(f.size_bytes))}</span><span className="muted">{new Date(f.created_at).toLocaleDateString('vi-VN')}</span><span className="actions"><button onClick={()=>downloadFile(f)} title="Tải xuống"><Download size={17}/></button><button onClick={()=>deleteFile(f)} title="Xóa"><Trash2 size={17}/></button></span></div>})}</div>
  <footer>© {new Date().getFullYear()} ANKER Cloud · Lưu trữ an toàn, truy cập mọi nơi.</footer></section></main>
  {preview&&<div className="modal" onClick={()=>setPreview(null)}><div className="preview" onClick={e=>e.stopPropagation()}><div className="preview-head"><b>{preview.name}</b><button onClick={()=>setPreview(null)}><X/></button></div>{preview.mime_type.startsWith('image/')?<img src={preview.url}/>:preview.mime_type.startsWith('video/')?<video src={preview.url} controls autoPlay/>:<audio src={preview.url} controls autoPlay/>}<button className="primary" onClick={()=>downloadFile(preview)}><Download size={17}/> Tải xuống</button></div></div>}
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
