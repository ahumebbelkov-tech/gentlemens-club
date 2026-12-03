function json(data, status = 200) {
    return Response.json(data, {
        status,
        headers: {
            "Cache-Control": "no-store"
        }
    });
}

export async function onRequestPost({ request, env }) {
    try {
        if (!env.DB) {
            throw new Error("D1 binding DB is missing");
        }

        const contentType = request.headers.get("content-type") || "";

        if (!contentType.includes("application/json")) {
            return json({ error: "Expected JSON" }, 415);
        }

        const data = await request.json();

        const name = String(data.client_name || "").trim();
        const phone = String(data.client_phone || "").trim();
        const serviceId = String(data.service_id || "").trim();
        const date = String(data.booking_date || "");
        const time = String(data.booking_time || "");

        if (
            name.length < 2 ||
            name.length > 80 ||
            phone.length < 7 ||
            phone.length > 25 ||
            !/^[0-9+\-()\s]+$/.test(phone) ||
            serviceId.length < 1 ||
            serviceId.length > 50
        ) {
            return json({ error: "Invalid client or service data" }, 400);
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return json({ error: "Invalid booking date" }, 400);
        }

        const parsedDate = new Date(`${date}T00:00:00Z`);

        if (
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== date
        ) {
            return json({ error: "Invalid calendar date" }, 400);
        }

        if (!/^([01]\d|19):00$/.test(time) || time < "09:00") {
            return json({ error: "Invalid booking time" }, 400);
        }

        const id = crypto.randomUUID();

        await env.DB.prepare(`
            INSERT INTO bookings (
                id,
                client_name,
                client_phone,
                service_id,
                booking_date,
                booking_time,
                status
            )
            VALUES (?, ?, ?, ?, ?, ?, 'confirmed')
        `)
        .bind(
            id,
            name,
            phone,
            serviceId,
            date,
            time
        )
        .run();

        return json({
            success: true,
            message: "Booking created",
            bookingId: id
        }, 201);

    } catch (error) {
        const message = String(error.message || "");

        if (
            message.includes("UNIQUE constraint failed") ||
            message.includes("unique_active_booking_slot")
        ) {
            return json({
                error: "This time slot is already booked"
            }, 409);
        }

        console.error("Booking error:", error);

        return json({
            error: "Could not create booking"
        }, 500);
    }
}
