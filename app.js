
document.addEventListener("DOMContentLoaded", () => {

    // MOBILE MENU

    const header = document.querySelector(".header");
    const nav = document.querySelector(".navigation");

    if (header && nav) {
        const menuButton = document.createElement("button");

        menuButton.className = "menu-toggle";
        menuButton.textContent = "☰";
        menuButton.setAttribute("aria-label", "Open menu");
        menuButton.setAttribute("aria-expanded", "false");

        header.insertBefore(menuButton, nav);

        menuButton.addEventListener("click", () => {
            const isOpen = nav.classList.toggle("active");

            menuButton.textContent = isOpen ? "✕" : "☰";
            menuButton.setAttribute("aria-expanded", String(isOpen));
        });

        nav.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", () => {
                nav.classList.remove("active");
                menuButton.textContent = "☰";
                menuButton.setAttribute("aria-expanded", "false");
            });
        });
    }

    // BOOKING FORM

    const booking = document.querySelector("#booking");

    if (booking) {
        booking.innerHTML = `
            <div class="booking-content">
                <p class="eyebrow">YOUR NEXT EXPERIENCE</p>
                <h2>BOOK YOUR VISIT</h2>

                <p class="booking-description">
                    Choose your service and leave your details.
                </p>

                <form id="booking-form" class="booking-form">

                    <label for="client-name">Your name</label>
                    <input
                        type="text"
                        id="client-name"
                        placeholder="Enter your name"
                        required
                        minlength="2"
                    >

                    <label for="client-phone">Phone number</label>
                    <input
                        type="tel"
                        id="client-phone"
                        placeholder="+380..."
                        required
                    >

                    <label for="service">Choose service</label>
                    <select id="service" required>
                        <option value="">Select a service</option>
                        <option value="Haircut">Classic haircut</option>
                        <option value="Beard">Beard styling</option>
                        <option value="Combo">Haircut + beard</option>
                    </select>

                    <label for="booking-date">Preferred date</label>
                    <input
                        type="date"
                        id="booking-date"
                        required
                    >

                    <button type="submit" class="primary-button">
                        SEND REQUEST
                    </button>

                    <p id="booking-message" aria-live="polite"></p>

                </form>
            </div>
        `;

        const dateInput = document.querySelector("#booking-date");

        const today = new Date();
        const localDate = new Date(
            today.getTime() - today.getTimezoneOffset() * 60000
        ).toISOString().split("T")[0];

        dateInput.min = localDate;

        const form = document.querySelector("#booking-form");
        const message = document.querySelector("#booking-message");

        form.addEventListener("submit", (event) => {
            event.preventDefault();

            if (!form.reportValidity()) return;

            const name = document.querySelector("#client-name").value.trim();
            const phone = document.querySelector("#client-phone").value.trim();
            const service = document.querySelector("#service").value;
            const date = dateInput.value;

            message.textContent =
                `Thank you, ${name}! Your demo request has been prepared.`;

            message.className = "success-message";

            form.reset();
            dateInput.min = localDate;
        });
    }

    // SCROLL ANIMATIONS

    const sections = document.querySelectorAll(
        ".services, .about, .gallery, .booking, .contact"
    );

    sections.forEach(section => {
        section.classList.add("reveal");
    });

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.12
        });

        sections.forEach(section => observer.observe(section));
    } else {
        sections.forEach(section => section.classList.add("visible"));
    }

});
