
import { useEffect, useState } from "react";

function App() {
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("http://localhost:8080/api/test/apartments")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Không lấy được dữ liệu căn hộ");
        }
        return response.json();
      })
      .then((data) => {
        setApartments(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  return (
    <div style={{ padding: "30px", fontFamily: "Arial" }}>
      <h1>🏢 Hệ thống quản lý chung cư An Cư</h1>
      <h2>Danh sách căn hộ</h2>

      {loading && <p>Đang tải dữ liệu...</p>}
      {error && <p style={{ color: "red" }}>Lỗi: {error}</p>}

      {!loading && !error && (
        <table border="1" cellPadding="12" cellSpacing="0">
          <thead>
            <tr>
              <th>ID</th>
              <th>Mã căn hộ</th>
              <th>Diện tích (m²)</th>
            </tr>
          </thead>
          <tbody>
            {apartments.map((apartment) => (
              <tr key={apartment.id}>
                <td>{apartment.id}</td>
                <td>{apartment.code}</td>
                <td>{apartment.areaM2}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default App;
