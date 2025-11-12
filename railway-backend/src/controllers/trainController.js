import pool from "../db.js";

/**
 * GET /api/train-services
 * optional query: route_id
 */
export async function listTrainServices(req, res) {
  try {
    const { route_id } = req.query;
    let q = `
      SELECT ts.id, ts.train_id, ts.train_name, ts.route_id, ts.no_of_seats, ts.distance_km, r.source, r.destination
      FROM train_services ts
      JOIN routes r ON ts.route_id = r.id
    `;
    const params = [];
    if (route_id) {
      q += " WHERE ts.route_id = ?";
      params.push(route_id);
    }
    q += " ORDER BY ts.id";

    const [rows] = await pool.query(q, params);
    res.json(rows);
  } catch (err) {
    console.error("listTrainServices error", err);
    res.status(500).json({ message: "DB error" });
  }
}

/**
 * GET /api/search
 * query: from, to, date (optional)
 * returns train services matching source->destination and availability for date (if provided)
 */
export async function searchTrains(req, res) {
  try {
    const { from, to, date } = req.query;
    if (!from || !to)
      return res.status(400).json({ message: "from and to are required" });

    if (!date) {
      // simple search without availability
      const q = `
        SELECT ts.id AS train_service_id, ts.train_id, ts.train_name, ts.no_of_seats, ts.distance_km
        FROM train_services ts
        JOIN routes r ON ts.route_id = r.id
        WHERE r.source = ? AND r.destination = ?
      `;
      const [rows] = await pool.query(q, [from, to]);
      return res.json(rows);
    }

    // search with availability
    const q = `
      SELECT
        ts.id AS train_service_id,
        ts.train_id,
        ts.train_name,
        ts.no_of_seats,
        COALESCE(b.booked_count, 0) AS booked_count,
        ts.no_of_seats - COALESCE(b.booked_count, 0) AS seats_available
      FROM train_services ts
      JOIN routes r ON ts.route_id = r.id
      LEFT JOIN (
        SELECT train_service_id, COUNT(*) AS booked_count
        FROM tickets
        WHERE travel_date = ? AND status = 'confirmed'
        GROUP BY train_service_id
      ) b ON b.train_service_id = ts.id
      WHERE r.source = ? AND r.destination = ?;
    `;
    const [rows] = await pool.query(q, [date, from, to]);
    return res.json(rows);
  } catch (err) {
    console.error("searchTrains error", err);
    res.status(500).json({ message: "DB error" });
  }
}
