
function json(data, status = 200) {
    return Response.json(data, {
        status,
        headers: {
            "Cache-Control": "no-store"
        }
    });
}

function authorize(request, env) {
    const password = env.ADMIN_PASSWORD;
    const provided = request.headers.get("X-Admin-Password");

    return Boolean(
        password &&
        provided &&
        provided === password
    );
}

// Получение списка записей
export async function onRequestGet({ request, env }) {
    if (!authorize(request, env)) {
        return json({ error: "Unauthorized" }, 401);
    }

    if (!env.DB) {
        return json({ error: "Database unavailable" }, 500);
    }

    try {
        const url = new URL(request.url);
        const date = url.searchParams.get("date");

        let query = `
            SELECT
                id,
                client_name,
                client_phone,
                service_id,
                booking_date,
                booking_time,
                status,
                created_at
            FROM bookings
        `;

        let statement;

        if (date) {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
                return json({ error: "Invalid date" }, 400);
            }

            query += `
                WHERE booking_date = ?
                ORDER BY booking_time ASC
            `;

            statement = env.DB.prepare(query).bind(date);
        } else {
            query += `
                ORDER BY booking_date ASC, booking_time ASC
            `;

            statement = env.DB.prepare(query);
        }

        const result = await statement.all();

        return json({
            success: true,
            bookings: result.results || []
        });

    } catch (error) {
        console.error("Admin bookings error:", error);

        return json({
            error: "Could not load bookings"
        }, 500);
    }
}

// Отмена записи
export async function onRequestPatch({ request, env }) {
    if (!authorize(request, env)) {
        return json({ error: "Unauthorized" }, 401);
    }

    if (!env.DB) {
        return json({ error: "Database unavailable" }, 500);
    }

    try {
        const data = await request.json();
        const bookingId = String(data.bookingId || "").trim();

        if (!bookingId) {
            return json({ error: "Booking ID required" }, 400);
        }

        const result = await env.DB.prepare(`
            UPDATE bookings
            SET status = 'cancelled'
            WHERE id = ?
              AND status = 'confirmed'
        `)
        .bind(bookingId)
        .run();

        if (!result.meta || result.meta.changes === 0) {
            return json({
                error: "Booking not found or already cancelled"
            }, 404);
        }

        return json({
            success: true,
            message: "Booking cancelled"
        });

    } catch (error) {
        console.error("Admin cancellation error:", error);

        return json({
            error: "Could not cancel booking"
        }, 500);
    }
}
