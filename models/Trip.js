const db = require("../config/db");

class Trip {
  // Fetch current load with database row lock
  static async getLoadWithLock(connection, loadId) {
    const [loads] = await connection.query(
      "SELECT * FROM loads WHERE id = ? FOR UPDATE",
      [loadId]
    );
    return loads && loads.length > 0 ? loads[0] : null;
  }

  // Update trip status and optional POD URL
  static async updateStatus(connection, loadId, nextStatus, podImageUrl = null) {
    let updateFields = ["status = ?"];
    let queryParams = [nextStatus];

    if (podImageUrl) {
      updateFields.push("pod_url = ?");
      queryParams.push(podImageUrl);
    }

    queryParams.push(loadId);

    await connection.query(
      `UPDATE loads SET ${updateFields.join(", ")}, updated_at = NOW() WHERE id = ?`,
      queryParams
    );
  }

  // Record audit log entry
  static async createAuditLog(connection, logData) {
    await connection.query(
      "INSERT INTO trip_audit_logs (load_id, updated_by_user_id, user_role, previous_status, new_status) VALUES (?, ?, ?, ?, ?)",
      [
        logData.loadId,
        logData.userId,
        logData.userRole,
        logData.previousStatus,
        logData.newStatus
      ]
    );
  }
}

module.exports = Trip;