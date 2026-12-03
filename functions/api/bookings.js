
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

function validDate(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const parsed = new Date(`${date}T00:00:00Z`);

    return (
        !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === date
    );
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

        // Перевірка клієнта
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

        // Перевірка послуги
        if (!SERVICES.has(serviceId)) {
            return json({
                success: false,
                code: "INVALID_SERVICE",
                error: "Обрана послуга не існує."
            }, 400);
        }

        // Перевірка дати
        if (!validDate(date)) {
            return json({
                success: false,
                code: "INVALID_DATE",
                error: "Некоректна дата запису."
            }, 400);
        }

        if (date < getKyivDate()) {
            return json({
                success: false,
                code: "PAST_DATE",
                error: "Не можна записатися на минулу дату."
            }, 400);
        }

        // Перевірка робочого часу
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

        // Створюємо запис лише якщо день і час не заблоковані.
        // Перевірка блокування та INSERT виконуються одним SQL-запитом.
        const id = crypto.randomUUID();

        const result = await env.DB.prepare(`
            INSERT INTO bookings (
                id,
                client_name,
                client_phone,
                service_id,
                booking_date,
                booking_time,
                status
            )
            SELECT ?, ?, ?, ?, ?, ?, 'confirmed'
            WHERE NOT EXISTS (
                SELECT 1
                FROM schedule_blocks
                WHERE block_date = ?
                  AND (
                      block_time = ?
                      OR block_time IS NULL
                  )
            )
        `)
        .bind(
            id,
            name,
            phone,
            serviceId,
            date,
            time,
            date,
            time
        )
        .run();

        // Якщо запис не створено, перевіряємо причину.
        if (!result.meta || result.meta.changes === 0) {
            const block = await env.DB.prepare(`
                SELECT block_time
                FROM schedule_blocks
                WHERE block_date = ?
                  AND (
                      block_time = ?
                      OR block_time IS NULL
                  )
                LIMIT 1
            `)
            .bind(date, time)
            .first();

            if (block) {
                return json({
                    success: false,
                    code: block.block_time === null
                        ? "DAY_BLOCKED"
                        : "TIME_BLOCKED",
                    error: block.block_time === null
                        ? "На цю дату запис закритий."
                        : "Цей час тимчасово заблокований."
                }, 409);
            }

            return json({
                success: false,
                code: "BOOKING_FAILED",
                error: "Не вдалося створити запис."
            }, 500);
        }

        return json({
            success: true,
            message: "Запис успішно створено.",
            bookingId: id
        }, 201);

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

        console.error("Booking API error:", error);

        return json({
            success: false,
            code: "SERVER_ERROR",
            error: "Не вдалося створити запис. Спробуй пізніше."
        }, 500);
    }
}
