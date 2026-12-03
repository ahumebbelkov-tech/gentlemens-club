
const SERVICES = new Set([
    "haircut",
    "beard",
    "combo"
]);

const WORKING_HOURS = new Set([
    "09:00", "10:00", "11:00",
    "12:00", "13:00", "14:00",
    "15:00", "16:00", "17:00",
    "18:00", "19:00"
]);

function json(data, status = 200) {
    return Response.json(data, {
        status,
        headers: {
            "Cache-Control": "no-store"
        }
    });
}

function getKyivDate() {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Kyiv",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());
}

function getKyivTime() {
    return new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Kyiv",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    }).format(new Date());
}

export async function onRequestPost({ request, env }) {
    try {
        if (!env.DB) {
            return json({ error: "Database unavailable" }, 500);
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
            !/^[0-9+\-()\s]+$/.test(phone)
        ) {
            return json({ error: "Invalid client information" }, 400);
        }

        if (!SERVICES.has(serviceId)) {
            return json({ error: "Unknown service" }, 400);
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return json({ error: "Invalid date" }, 400);
        }

        const parsedDate = new Date(`${date}T00:00:00Z`);

        if (
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== date
        ) {
            return json({ error: "Invalid calendar date" }, 400);
        }

        const today = getKyivDate();

        if (date < today) {
            return json({ error: "Cannot book a past date" }, 400);
        }

        if (!WORKING_HOURS.has(time)) {
            return json({ error: "Unavailable working time" }, 400);
        }

        if (date === today && time <= getKyivTime()) {
            return json({ error: "This time has already passed" }, 400);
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
        .bind(id, name, phone, serviceId, date, time)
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
