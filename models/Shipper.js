const db = require("../config/db");

class Shipper {
  // Mobile number ke basis par existing shipper search karna
  static async findByPhone(phone) {
    const [rows] = await db.query("SELECT id FROM shippers WHERE phone = ?", [phone]);
    return rows && rows.length > 0 ? rows[0] : null;
  }

  // Naya shipper account insert karna
  static async create(data) {
    const query = `
      INSERT INTO shippers 
      (company_name, name, phone, email, city, state, gst_number, gst_certificate, id_proof, password, status) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    `;

    const values = [
      data.company_name,
      data.name,
      data.phone,
      data.email || null,
      data.city,
      data.state,
      data.gst_number || null,
      data.gst_certificate,
      data.id_proof,
      data.password
    ];

    const [result] = await db.query(query, values);
    return result.insertId;
  }
}

module.exports = Shipper;