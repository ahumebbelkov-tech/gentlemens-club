
function json(data, status = 200) {
    return Response.json(data, {
        status,
        headers: {
            "Cache-Control": "no-store"
        }
    });
}

function isValidDate(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const parsedDate = new Date(`${date}T00:00:00Z`);

    return (
        !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.toISOString().slice(0, 10) === date
    );
}

export async function onRequestGet({ request, env }) {
    try {
        const url = new URL(request.url);
        const date = url.searchParams.get("date");

        if (!date || !isValidDate(date)) {
            return json({
                success: false,
                error: "Invalid date. Use YYYY-MM-DD."
            }, 400);
        }

        if (!env.DB) {
            throw new Error("D1 database binding DB is missing.");
        }

        // Получаем подтверждённые записи
        const bookingsResult = await env.DB.prepare(`
            SELECT booking_time
            FROM bookings
            WHERE booking_date = ?
              AND status = 'confirmed'
            ORDER BY booking_time
        `)
        .bind(date)
        .all();

        const bookedTimes = (bookingsResult.results || []).map(
            booking => booking.booking_time
        );

        // Получаем блокировки расписания
        const blocksResult = await env.DB.prepare(`
            SELECT block_time, reason
            FROM schedule_blocks
            WHERE block_date = ?
        `)
        .bind(date)
        .all();

        const blocks = blocksResult.results || [];

        // Проверяем, закрыт ли весь день
        const isClosed = blocks.some(
            block => block.block_time === null
        );

        // Получаем заблокированные часы
        const blockedTimes = blocks
            .filter(block => block.block_time !== null)
            .map(block => block.block_time);

        return json({
            success: true,
            date,
            bookedTimes,
            blockedTimes,
            isClosed
        });

    } catch (error) {
        console.error("Availability error:", error);

        return json({
            success: false,
            error: "Failed to load availability."
        }, 500);
    }
}
