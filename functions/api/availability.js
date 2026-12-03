
function json(data, status = 200) {
    return Response.json(data, {
        status,
        headers: {
            "Cache-Control": "no-store"
        }
    });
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

export async function onRequestGet({ request, env }) {
    try {
        const url = new URL(request.url);
        const date = url.searchParams.get("date");

        if (!date || !validDate(date)) {
            return json({
                success: false,
                error: "Invalid date. Use YYYY-MM-DD."
            }, 400);
        }

        if (!env.DB) {
            return json({
                success: false,
                error: "Database unavailable."
            }, 500);
        }

        const [bookingsResult, blocksResult, dayBlock] =
            await Promise.all([
                env.DB.prepare(`
                    SELECT booking_time
                    FROM bookings
                    WHERE booking_date = ?
                      AND status = 'confirmed'
                    ORDER BY booking_time
                `).bind(date).all(),

                env.DB.prepare(`
                    SELECT block_time, reason
                    FROM schedule_blocks
                    WHERE block_date = ?
                      AND block_time IS NOT NULL
                    ORDER BY block_time
                `).bind(date).all(),

                env.DB.prepare(`
                    SELECT id, reason
                    FROM schedule_blocks
                    WHERE block_date = ?
                      AND block_time IS NULL
                    LIMIT 1
                `).bind(date).first()
            ]);

        const bookedTimes = (bookingsResult.results || [])
            .map(item => item.booking_time);

        const blockedTimes = (blocksResult.results || [])
            .map(item => item.block_time);

        return json({
            success: true,
            date,
            bookedTimes,
            blockedTimes,
            dayBlocked: Boolean(dayBlock),
            dayBlockReason: dayBlock?.reason || null
        });

    } catch (error) {
        console.error("Availability error:", error);

        return json({
            success: false,
            error: "Failed to load availability."
        }, 500);
    }
}
