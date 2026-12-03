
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
            return json({
                success: false,
                code: "DATABASE_ERROR",
                error: "База даних тимчасово недоступна."
            }, 500);
        }

        const contentType = request.headers.get("content-type") || "";

        if (!contentType.includes("application/json")) {
            return json({
                success: false,
                code: "INVALID_CONTENT_TYPE",
                error: "Неправильний формат запиту."
            }, 415);
        }

        let data;

        try {
            data = await request.json();
        } catch {
            return json({
                success: false,
                code: "INVALID_JSON",
                error: "Некоректні дані."
            }, 400);
        }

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
            return json({
                success: false,
                code: "INVALID_CLIENT",
                error: "Перевір ім'я та номер телефону."
            }, 400);
        }

        if (!SERVICES.has(serviceId)) {
            return json({
                success: false,
                code: "INVALID_SERVICE",
                error: "Обрана послуга не існує."
            }, 400);
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return json({
                success: false,
                code: "INVALID_DATE",
                error: "Некоректна дата запису."
            }, 400);
        }

        const parsedDate = new Date(`${date}T00:00:00Z`);

        if (
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== date
        ) {
            return json({
                success: false,
                code: "INVALID_DATE",
                error: "Такої календарної дати не існує."
            }, 400);
        }

        if (date < getKyivDate()) {
            return json({
                success: false,
                code: "PAST_DATE",
                error: "Не можна записатися на минулу дату."
            }, 400);
        }

        if (!WORKING_HOURS.has(time)) {
            return json({
                success: false,
                code: "INVALID_TIME",
                error: "Обраний час недоступний."
            }, 400);
        }

        if (date === getKyivDate() && time <= getKyivTime()) {
            return json({
                success: false,
                code: "PAST_TIME",
                error: "Цей час уже минув."
            }, 400);
        }

        const id = crypto.randomUUID();

        try {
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

        } catch (error) {
            const message = String(error.message || "");

            if (
                message.includes("UNIQUE constraint failed") ||
                message.includes("unique_active_booking_slot")
            ) {
                return json({
                    success: false,
                    code: "SLOT_TAKEN",
                    error: "Цей час щойно зайняли. Обери інший."
                }, 409);
            }

            throw error;
        }

        return json({
            success: true,
            message: "Запис успішно створено.",
            bookingId: id
        }, 201);

    } catch (error) {
        console.error("Booking API error:", error);

        return json({
            success: false,
            code: "SERVER_ERROR",
            error: "Не вдалося створити запис. Спробуй пізніше."
        }, 500);
    }
}
