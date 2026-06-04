import React, { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged 
} from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  onSnapshot, 
  doc, 
  updateDoc 
} from 'firebase/firestore';

// Fake danh sách sự kiện hiển thị trên Website bán vé
const EVENTS = [
  { id: 'ev01', name: 'LiveShow Mỹ Tâm - Tri Âm', price: '500.000 đ', image: '🎤' },
  { id: 'ev02', name: 'Chung Kết Rap Việt 2026', price: '800.000 đ', image: '🔥' },
  { id: 'ev03', name: 'Đại Nhạc Hội EDM SoundFest', price: '450.000 đ', image: '⚡' }
];

export default function App() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [myTickets, setMyTickets] = useState([]);
  const [isRegister, setIsRegister] = useState(false);

  // 1. Theo dõi trạng thái Đăng nhập của User
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // 2. Lấy danh sách vé đã đặt từ Serverless Firestore (Realtime)
  useEffect(() => {
    if (!user) {
      setMyTickets([]);
      return;
    }
    const q = query(collection(db, "tickets"), where("userId", "==", user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ticketsData = [];
      snapshot.forEach((doc) => {
        ticketsData.push({ id: doc.id, ...doc.data() });
      });
      setMyTickets(ticketsData);
    });
    return () => unsubscribe();
  }, [user]);

  // 3. Logic Đăng ký / Đăng nhập
  const handleAuth = async (e) => {
    e.preventDefault();
    try {
      if (isRegister) {
        await createUserWithEmailAndPassword(auth, email, password);
        alert('Đăng ký tài khoản Serverless thành công!');
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        alert('Đăng nhập thành công!');
      }
    } catch (error) {
      alert('Lỗi: ' + error.message);
    }
  };

  // 4. Logic ĐẶT VÉ + TRIGGER GỬI EMAIL
  const handleBookTicket = async (eventName) => {
    if (!user) return alert('Vui lòng đăng nhập để đặt vé!');
    try {
      // Lệnh 1: Ghi dữ liệu đặt vé vào Firestore
      await addDoc(collection(db, "tickets"), {
        userId: user.uid,
        userEmail: user.email,
        eventName: eventName,
        status: "Đã đặt thành công",
        createdAt: new Date().toLocaleString('vi-VN')
      });

      // Lệnh 2: Ghi dữ liệu vào bảng "mail" để kích hoạt Extension tự gửi email qua cổng Gmail/SendGrid
      await addDoc(collection(db, "mail"), {
        to: user.email,
        message: {
          subject: `[SERVERLESS TICKET] Xác nhận đặt vé thành công: ${eventName}`,
          text: `Chúc mừng bạn đã đặt thành công vé cho sự kiện ${eventName}.`,
          html: `
            <div style="font-family: Arial; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
              <h2 style="color: #28a745;">🎟️ VÉ ĐIỆN TỬ HỢP LỆ</h2>
              <p>Xin chào, <b>${user.email}</b></p>
              <p>Hệ thống Serverless xác nhận bạn đã đặt thành công vé cho sự kiện:</p>
              <div style="background: #f8f9fa; padding: 15px; border-left: 5px solid #28a745; margin: 15px 0;">
                <h3 style="margin: 0;">${eventName}</h3>
                <p style="margin: 5px 0; color: #666; font-size: 13px;">Trạng thái: Vé điện tử đã kích hoạt trên Cloud</p>
              </div>
              <p style="color: #ff5722; font-size: 12px;">*Vui lòng xuất trình email này tại quầy sự kiện để đổi vé cứng.</p>
            </div>
          `
        }
      });

      alert(`Đặt vé thành công! Kiểm tra hộp thư của bạn (${user.email}) để nhận vé điện tử thật nhé!`);
    } catch (error) {
      alert('Đặt vé thất bại: ' + error.message);
    }
  };

  // 5. Logic HỦY VÉ (Serverless - Cập nhật trạng thái trên Cloud)
  const handleCancelTicket = async (ticketId) => {
    try {
      const ticketRef = doc(db, "tickets", ticketId);
      await updateDoc(ticketRef, {
        status: "Đã hủy vé"
      });
      alert('Hủy vé thành công!');
    } catch (error) {
      alert('Hủy vé thất bại: ' + error.message);
    }
  };

  // GIAO DIỆN CHƯA ĐĂNG NHẬP (Đã được căn đều ra CHÍNH GIỮA màn hình)
  if (!user) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh', 
        width: '100vw',
        backgroundColor: '#f5f5f5',
        position: 'fixed',
        top: 0,
        left: 0,
        fontFamily: 'Arial'
      }}>
        <div style={{ 
          width: '100%',
          maxWidth: '400px', 
          padding: '30px', 
          backgroundColor: '#ffffff',
          border: '1px solid #e0e0e0', 
          borderRadius: '12px', 
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
        }}>
          <h2 style={{ textAlign: 'center', color: '#333', marginBottom: '20px' }}>
            {isRegister ? '🔐 ĐĂNG KÝ HỆ THỐNG VÉ' : '🔑 ĐĂNG NHẬP HỆ THỐNG VÉ'}
          </h2>
          <form onSubmit={handleAuth}>
            <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#555' }}>Email</label>
            <input type="email" placeholder="example@gmail.com" value={email} onChange={e => setEmail(e.target.value)} required style={{ width: '100%', padding: '12px', margin: '8px 0 15px 0', borderRadius: '6px', border: '1px solid #ccc', boxSizing: 'border-box' }} />
            
            <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#555' }}>Mật khẩu</label>
            <input type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required style={{ width: '100%', padding: '12px', margin: '8px 0 20px 0', borderRadius: '6px', border: '1px solid #ccc', boxSizing: 'border-box' }} />
            
            <button type="submit" style={{ width: '100%', padding: '12px', background: '#007bff', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '16px', fontWeight: 'bold' }}>
              {isRegister ? 'Tạo tài khoản ngay' : 'Đăng nhập vào hệ thống'}
            </button>
          </form>
          <p onClick={() => setIsRegister(!isRegister)} style={{ color: '#007bff', cursor: 'pointer', textAlign: 'center', marginTop: '20px', fontSize: '14px' }}>
            {isRegister ? 'Đã có tài khoản? Đăng nhập ngay' : 'Chưa có tài khoản? Đăng ký ngay'}
          </p>
        </div>
      </div>
    );
  }

  // GIAO DIỆN CHÍNH WEBSITE BÁN VÉ THỰC TẾ
  return (
    <div style={{ padding: '20px', fontFamily: 'Arial', maxWidth: '1000px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #eee', paddingBottom: '10px' }}>
        <h1>🎟️ SERVERLESS TICKET HUB</h1>
        <div>
          <span>Xin chào, <b>{user.email}</b> </span>
          <button onClick={() => signOut(auth)} style={{ padding: '5px 10px', background: '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Đăng xuất</button>
        </div>
      </div>

      {/* Thân trang: Chia làm 2 cột */}
      <div style={{ display: 'flex', gap: '30px', marginTop: '30px' }}>
        
        {/* CỘT TRÁI: DANH SÁCH SỰ KIỆN MỞ BÁN */}
        <div style={{ flex: 2 }}>
          <h2>🔥 Sự Kiện Ca Nhạc Đang Mở Bán</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            {EVENTS.map(ev => (
              <div key={ev.id} style={{ border: '1px solid #ddd', padding: '15px', borderRadius: '8px', textAlign: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                <div style={{ fontSize: '40px', marginBottom: '10px' }}>{ev.image}</div>
                <h3 style={{ margin: '5px 0' }}>{ev.name}</h3>
                <p style={{ color: '#ff5722', fontWeight: 'bold' }}>{ev.price}</p>
                <button onClick={() => handleBookTicket(ev.name)} style={{ padding: '8px 15px', background: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                  🛒 Đặt Vé Ngay
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* CỘT PHẢI: QUẢN LÝ VÉ CÁ NHÂN (DỮ LIỆU TỪ CLOUD BẮN VỀ) */}
        <div style={{ flex: 1, background: '#f8f9fa', padding: '20px', borderRadius: '8px', minHeight: '300px' }}>
          <h2>📋 Vé Đã Mua Của Bạn ({myTickets.length})</h2>
          {myTickets.length === 0 ? (
            <p style={{ color: '#777' }}>Bạn chưa đặt chiếc vé nào.</p>
          ) : (
            myTickets.map(ticket => (
              <div key={ticket.id} style={{ background: 'white', padding: '12px', borderRadius: '6px', marginBottom: '10px', borderLeft: ticket.status.includes('hủy') ? '5px solid #dc3545' : '5px solid #28a745', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                <h4 style={{ margin: '0 0 5px 0' }}>{ticket.eventName}</h4>
                <p style={{ fontSize: '12px', color: '#666', margin: '2px 0' }}>Ngày đặt: {ticket.createdAt}</p>
                <p style={{ fontSize: '13px', fontWeight: 'bold', color: ticket.status.includes('hủy') ? '#dc3545' : '#28a745', margin: '5px 0' }}>Trạng thái: {ticket.status}</p>
                
                {/* Nếu chưa hủy thì hiện nút Hủy */}
                {!ticket.status.includes('hủy') && (
                  <button onClick={() => handleCancelTicket(ticket.id)} style={{ padding: '3px 8px', background: 'transparent', color: '#dc3545', border: '1px solid #dc3545', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', marginTop: '5px' }}>
                    ❌ Hủy vé này
                  </button>
                )}
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
}
