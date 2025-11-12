import pool from "../db.js";

// ✅ make sure function is declared as export
export async function createBooking(req, res) {
  const { customer_id, passenger_name, travel_date, train_service_id, class_id } = req.body;

  if (!passenger_name || !travel_date || !train_service_id) {
    return res.status(400).json({ message: 'passenger_name, travel_date, train_service_id are required' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Lock the train_service row to serialize availability checks
    const [trainRows] = await conn.query(
      'SELECT id, no_of_seats FROM train_services WHERE id = ? FOR UPDATE',
      [train_service_id]
    );
    if (trainRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Train service not found' });
    }
    const no_of_seats = trainRows[0].no_of_seats;

    // Count confirmed tickets for this train/date
    const [countRows] = await conn.query(
      `SELECT COUNT(*) AS booked_count
       FROM tickets
       WHERE train_service_id = ? AND travel_date = ? AND status = 'confirmed'`,
      [train_service_id, travel_date]
    );
    const booked_count = Number(countRows[0].booked_count || 0);

    if (booked_count >= no_of_seats) {
      await conn.rollback();
      return res.status(409).json({ message: 'No seats available for this train on selected date' });
    }

    // Compute fare
    let fare = 0;
    if (class_id) {
      const [classRows] = await conn.query('SELECT fare FROM classes WHERE id = ?', [class_id]);
      if (classRows.length) fare = Number(classRows[0].fare);
    }

    const ticket_code = `TKT-${Date.now()}`;
    const [ins] = await conn.query(
      `INSERT INTO tickets (ticket_code, customer_id, passenger_name, travel_date, train_service_id, class_id, fare_paid, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [ticket_code, customer_id || null, passenger_name, travel_date, train_service_id, class_id || null, fare, 'confirmed']
    );

    await conn.commit();
    res.status(201).json({ ticket_id: ins.insertId, ticket_code, fare });
  } catch (err) {
    await conn.rollback();
    console.error('createBooking error', err);
    res.status(500).json({ message: 'Booking failed', error: err.message });
  } finally {
    conn.release();
  }
}
