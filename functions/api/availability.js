export async function onRequestGet({ request, env }) {
    try {
        const url = new URL(request.url);
        const date = url.searchParams.get("date");

        if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return Response.json(
                { error: "Invalid date. Use YYYY-MM-DD." },
                { status: 400 }
            );
        }

        const parsedDate = new Date(`${date}T00:00:00Z`);

        if (
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== date
        ) {
            return Response.json(
                { error: "Invalid calendar date." },
                { status: 400 }
            );
        }

        if (!env.DB) {
            throw new Error("D1 database binding DB is missing.");
        }

        const result = await env.DB
            .prepare(`
                SELECT booking_time
                FROM bookings
                WHERE booking_date = ?
                AND status = 'confirmed'
                ORDER BY booking_time
            `)
            .bind(date)
            .all();

        const bookedTimes = (result.results || []).map(
            (booking) => booking.booking_time
        );

        return Response.json(
            {
                success: true,
                date,
                bookedTimes
            },
            {
                headers: {
                    "Cache-Control": "no-store"
                }
            }
        );
    } catch (error) {
        console.error("Availability error:", error);

        return Response.json(
            { error: "Failed to load availability." },
            { status: 500 }
        );
    }
}
