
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

    return Boolean(password && provided && provided === password);
}

function validDate(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const parsed = new Date(`${date}T00:00:00Z`);

    return !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === date;
}

const WORKING_HOURS = new Set([
    "09:00", "10:00", "11:00",
    "12:00", "13:00", "14:00",
    "15:00", "16:00", "17:00",
    "18:00", "19:00"
]);

// Получить все блокировки
export async function onRequestGet({ request, env }) {
    if (!authorize(request, env)) {
        return json({ error: "Unauthorized" }, 401);
    }

    if (!env.DB) {
        return json({ error: "Database unavailable" }, 500);
    }

    try {
        const result = await env.DB.prepare(`
            SELECT id, block_date, block_time, reason, created_at
            FROM schedule_blocks
            ORDER BY block_date ASC, block_time ASC
        `).all();

        return json({
            success: true,
            blocks: result.results || []
        });

    } catch (error) {
        console.error("Schedule GET error:", error);

        return json({
            error: "Could not load schedule"
        }, 500);
    }
}

// Добавить блокировку дня или часа
export async function onRequestPost({ request, env }) {
    if (!authorize(request, env)) {
        return json({ error: "Unauthorized" }, 401);
    }

    if (!env.DB) {
        return json({ error: "Database unavailable" }, 500);
    }

    try {
        let data;

        try {
            data = await request.json();
        } catch {
            return json({ error: "Invalid JSON body" }, 400);
        }

        const date = String(data.date || "");

        const time = data.time == null || data.time === ""
            ? null
            : String(data.time);

        const reason = String(data.reason || "")
            .trim()
            .slice(0, 120);

        if (!validDate(date)) {
            return json({ error: "Invalid date" }, 400);
        }

        if (time !== null && !WORKING_HOURS.has(time)) {
            return json({ error: "Invalid working time" }, 400);
        }

        // Проверяем существующие блокировки на эту дату
        const existingBlocks = await env.DB.prepare(`
            SELECT id, block_time
            FROM schedule_blocks
            WHERE block_date = ?
        `).bind(date).all();

        const blocks = existingBlocks.results || [];

        if (time !== null) {
            // Если день уже закрыт, отдельный час блокировать бессмысленно
            const dayAlreadyBlocked = blocks.some(
                block => block.block_time === null
            );

            if (dayAlreadyBlocked) {
                return json({
                    error: "This entire day is already blocked"
                }, 409);
            }

            // Проверяем повторную блокировку этого часа
            const timeAlreadyBlocked = blocks.some(
                block => block.block_time === time
            );

            if (timeAlreadyBlocked) {
                return json({
                    error: "This time is already blocked"
                }, 409);
            }

        } else {
            // Если закрываем весь день, проверяем любые блокировки на нём
            if (blocks.length > 0) {
                return json({
                    error: "This date already has schedule blocks"
                }, 409);
            }
        }

        // Проверяем подтверждённые записи клиентов
        let existingBooking;

        if (time !== null) {
            existingBooking = await env.DB.prepare(`
                SELECT id
                FROM bookings
                WHERE booking_date = ?
                  AND booking_time = ?
                  AND status = 'confirmed'
                LIMIT 1
            `).bind(date, time).first();

        } else {
            existingBooking = await env.DB.prepare(`
                SELECT id
                FROM bookings
                WHERE booking_date = ?
                  AND status = 'confirmed'
                LIMIT 1
            `).bind(date).first();
        }

        if (existingBooking) {
            return json({
                error: time !== null
                    ? "This time has a confirmed booking. Cancel the booking first."
                    : "This date has confirmed bookings. Cancel them first."
            }, 409);
        }

        // Создаём блокировку
        const id = crypto.randomUUID();

        await env.DB.prepare(`
            INSERT INTO schedule_blocks (
                id,
                block_date,
                block_time,
                reason
            )
            VALUES (?, ?, ?, ?)
        `).bind(
            id,
            date,
            time,
            reason
        ).run();

        return json({
            success: true,
            message: "Schedule block created",
            id
        }, 201);

    } catch (error) {
        console.error("Schedule POST error:", error);

        // Защита от конфликта уникального индекса
        if (
            String(error.message || "").toLowerCase().includes("unique")
        ) {
            return json({
                error: "This schedule block already exists"
            }, 409);
        }

        return json({
            error: "Could not create schedule block"
        }, 500);
    }
}

// Удалить блокировку
export async function onRequestDelete({ request, env }) {
    if (!authorize(request, env)) {
        return json({ error: "Unauthorized" }, 401);
    }

    if (!env.DB) {
        return json({ error: "Database unavailable" }, 500);
    }

    try {
        const url = new URL(request.url);
        const id = url.searchParams.get("id");

        if (!id) {
            return json({ error: "Block ID required" }, 400);
        }

        const result = await env.DB.prepare(`
            DELETE FROM schedule_blocks
            WHERE id = ?
        `).bind(id).run();

        if (!result.meta || result.meta.changes === 0) {
            return json({ error: "Block not found" }, 404);
        }

        return json({
            success: true,
            message: "Schedule block removed"
        });

    } catch (error) {
        console.error("Schedule DELETE error:", error);

        return json({
            error: "Could not remove schedule block"
        }, 500);
    }
}
