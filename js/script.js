
document.addEventListener("DOMContentLoaded", () => {
    const t = value => window.UyTopLang ? UyTopLang.t(value) : value;
    const housesGrid = document.getElementById("houses-grid");
    const pageTitle = document.getElementById("page-title");
    const pageCount = document.getElementById("page-count");
    const searchInput = document.getElementById("search-input");
    const roomsFilter = document.getElementById("rooms-filter");
    const sortSelect = document.getElementById("sort-select");
    let pageUylar = [];

    if (document.querySelector(".mySwiper") && typeof Swiper !== "undefined") {
        new Swiper(".mySwiper", {
            loop: true,
            autoplay: { delay: 4000, disableOnInteraction: false },
            navigation: { nextEl: ".swiper-button-next", prevEl: ".swiper-button-prev" },
            pagination: { el: ".swiper-pagination", clickable: true },
            speed: 700
        });
    }

    const getPrice = price => Number(String(price || "").replace(/[^\d]/g, "")) || 0;
    const formatPrice = price => getPrice(price).toLocaleString("en-US");
    const localizeHouseTitle = title => {
        const lang = window.UyTopLang ? UyTopLang.getLanguage() : "uz";
        const value = String(title || "");
        if (lang === "ru") return value
            .replace(/(\d+)\s*xonali\s*xonadon/gi, "$1-комнатная квартира")
            .replace(/(\d+)\s*xonali/gi, "$1-комнатный")
            .replace(/xonadon/gi, "квартира")
            .replace(/hovli uy/gi, "частный дом")
            .replace(/hovli/gi, "дом");
        if (lang === "oz") return t(value);
        return value;
    };
    const localizeRegion = region => {
        const value = String(region || "");
        if ((window.UyTopLang ? UyTopLang.getLanguage() : "uz") !== "ru") return t(value);
        return value
            .replace(/Toshkent sh\./g, "г. Ташкент")
            .replace(/Toshkent vil\./g, "Ташкентская обл.")
            .replace(/Qashqadaryo sh\./g, "г. Кашкадарья")
            .replace(/Samarqand sh\./g, "г. Самарканд")
            .replace(/Farg'ona sh\./g, "г. Фергана")
            .replace(/Qarshi sh\./g, "г. Карши")
            .replace(/Urganch sh\./g, "г. Ургенч")
            .replace(/Jizzax sh\./g, "г. Джизак")
            .replace(/ t\./g, " р-н");
    };
    const localizeFloor = floor => {
        const value = String(floor || "");
        const lang = window.UyTopLang ? UyTopLang.getLanguage() : "uz";
        if (lang === "ru") return value.replace(/qavatli/gi, "этажный").replace(/qavat/gi, "этаж");
        return lang === "oz" ? t(value) : value;
    };
    const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);

    function setupRoomsOptions(path) {
        if (!roomsFilter) return;
        let options;
        if (path.includes("uchazka.html")) {
            options = [["all", "Barcha xonalar (5–10)"], ["5", "5 xonali"], ["6", "6 xonali"], ["7", "7 xonali"], ["8", "8 xonali"], ["9+", "9+ xonali"]];
        } else if (path.includes("dom.html")) {
            options = [["all", "Barcha xonalar (1–4)"], ["1", "1 xonali"], ["2", "2 xonali"], ["3", "3 xonali"], ["4", "4 xonali"]];
        } else {
            options = [["all", "Barcha xonalar"], ["1-2", "1–2 xonali"], ["3-4", "3–4 xonali"], ["5-7", "5–7 xonali (Hovli)"], ["8+", "8+ xonali (Katta villa)"]];
        }
        const selected = roomsFilter.value || "all";
        roomsFilter.innerHTML = options.map(([value, label]) => `<option value="${value}">${escapeHTML(t(label))}</option>`).join("");
        roomsFilter.value = options.some(item => item[0] === selected) ? selected : "all";
    }

    function setupSortOptions(path) {
        if (!sortSelect) return;
        const options = [["default", "Saralash: Standart"], ["price-asc", "Narx: Arzondan qimmatga"], ["price-desc", "Narx: Qimmatdan arzonga"], ["area-desc", "Maydon: Kattadan kichikka"]];
        if (path.includes("uchazka.html")) options.push(["rooms-desc", "Xonalar: Ko'pdan kamga"]);
        options.push(["discount-desc", "Chegirma: Eng katta aksiya"]);
        const selected = sortSelect.value || "default";
        sortSelect.innerHTML = options.map(([value, label]) => `<option value="${value}">${escapeHTML(t(label))}</option>`).join("");
        sortSelect.value = options.some(item => item[0] === selected) ? selected : "default";
    }

    function pageTitleKey(path) {
        if (path.includes("dom.html")) return "Ko'p Qavatli Uylar";
        if (path.includes("uchazka.html")) return "Hovlili Uylar";
        if (path.includes("aksiya.html")) return "Aksiyali Uylar";
        return "Barcha Uylar";
    }

    async function initUyTop() {
        if (!housesGrid) return;
        try {
            const response = await fetch("./json/uylar.json");
            if (!response.ok) throw new Error("uylar.json yuklanmadi");
            const allUylar = await response.json();
            if (!Array.isArray(allUylar)) throw new Error("JSON massivi noto'g'ri");
            const path = location.pathname.toLowerCase();
            const titleKey = pageTitleKey(path);
            if (path.includes("dom.html")) pageUylar = allUylar.filter(u => u.type === "kop-qavatli");
            else if (path.includes("uchazka.html")) pageUylar = allUylar.filter(u => u.type === "hovlili");
            else if (path.includes("aksiya.html")) pageUylar = allUylar.filter(u => u.isAksiya === true);
            else pageUylar = allUylar;
            if (pageTitle) pageTitle.textContent = t(titleKey);
            setupRoomsOptions(path);
            setupSortOptions(path);
            applyFiltersAndSort();
        } catch (error) {
            console.error("UyTop xatoligi:", error);
            housesGrid.innerHTML = `<p class="load-error">${t("Uylar yuklanmadi! JSON faylini tekshiring.")}</p>`;
        }
    }

    function applyFiltersAndSort() {
        let result = [...pageUylar];
        const query = searchInput ? searchInput.value.trim().toLocaleLowerCase() : "";
        if (query) result = result.filter(u => `${u.title || ""} ${u.region || ""}`.toLocaleLowerCase().includes(query));
        const roomVal = roomsFilter ? roomsFilter.value : "all";
        if (roomVal !== "all") {
            if (roomVal === "1-2") result = result.filter(u => u.rooms >= 1 && u.rooms <= 2);
            else if (roomVal === "3-4") result = result.filter(u => u.rooms >= 3 && u.rooms <= 4);
            else if (roomVal === "5-7") result = result.filter(u => u.rooms >= 5 && u.rooms <= 7);
            else if (roomVal === "8+") result = result.filter(u => u.rooms >= 8);
            else if (roomVal === "9+") result = result.filter(u => u.rooms >= 9);
            else result = result.filter(u => Number(u.rooms) === Number(roomVal));
        }
        const sortVal = sortSelect ? sortSelect.value : "default";
        if (sortVal === "price-asc") result.sort((a, b) => getPrice(a.price) - getPrice(b.price));
        else if (sortVal === "price-desc") result.sort((a, b) => getPrice(b.price) - getPrice(a.price));
        else if (sortVal === "area-desc") result.sort((a, b) => Number(b.area) - Number(a.area));
        else if (sortVal === "rooms-desc") result.sort((a, b) => Number(b.rooms) - Number(a.rooms));
        else if (sortVal === "discount-desc") result.sort((a, b) => Number(b.discount) - Number(a.discount));
        if (pageCount) pageCount.textContent = `${result.length} ${t("ta taklif topildi")}`;
        renderCards(result);
    }

    function renderCards(list) {
        if (!housesGrid) return;
        if (!list.length) {
            housesGrid.innerHTML = `<p class="empty-result">${t("So'rovingiz bo'yicha uy topilmadi.")}</p>`;
            return;
        }
        housesGrid.innerHTML = list.map(uy => `
            <article class="house-card">
                <div class="card-img">
                    ${uy.isAksiya ? `<span class="aksiya-badge">-${escapeHTML(uy.discount)}% ${t("Aksiya")}</span>` : ""}
                    <span class="type-badge">${t(uy.type === "kop-qavatli" ? "Ko'p qavatli" : "Hovli")}</span>
                    <img src="${escapeHTML(uy.image || "./img/key.png")}" alt="${escapeHTML(uy.title || "Uy")}" loading="lazy" onerror="this.onerror=null;this.src='./img/key.png';">
                </div>
                <div class="card-content">
                    <span class="card-region">📍 ${escapeHTML(localizeRegion(uy.region || ""))}</span>
                    <h3 class="card-title">${escapeHTML(localizeHouseTitle(uy.title || ""))}</h3>
                    <div class="card-specs">
                        <span><i class='bx bx-home'></i> ${escapeHTML(uy.rooms || 0)} ${t("xona")}</span>
                        <span><i class='bx bx-ruler'></i> ${escapeHTML(uy.area || 0)} m²</span>
                        <span><i class='bx bx-buildings'></i> ${escapeHTML(localizeFloor(uy.floor || ""))}</span>
                    </div>
                    <div class="card-footer">
                        <div class="card-price">
                            ${uy.oldPrice ? `<span class="old-price">${formatPrice(uy.oldPrice)} ${t("mln so'm")}</span>` : ""}
                            <span class="new-price">${formatPrice(uy.price)} ${t("mln so'm")}</span>
                        </div>
                        <a href="./kalit.html?uy=${encodeURIComponent(uy.id)}" class="card-btn">${t("Uyni sotib olish")} <i class='bx bx-right-arrow-alt'></i></a>
                    </div>
                </div>
            </article>
        `).join("");
    }

    searchInput?.addEventListener("input", applyFiltersAndSort);
    roomsFilter?.addEventListener("change", applyFiltersAndSort);
    sortSelect?.addEventListener("change", applyFiltersAndSort);
    document.addEventListener("uytop:languagechange", () => {
        if (housesGrid) {
            const path = location.pathname.toLowerCase();
            if (pageTitle) pageTitle.textContent = t(pageTitleKey(path));
            setupRoomsOptions(path);
            setupSortOptions(path);
            applyFiltersAndSort();
        }
    });
    initUyTop();
});
