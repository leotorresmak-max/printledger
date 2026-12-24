/* PrintLedger · gestor (generado desde v15) */

    const defaultData = {
        settings: {
            businessName: "Mi Taller 3D",
            currency: "$ ",
            currencyCode: "COP",
            kwhCost: 950,
            designRate: 25000,
            laborRate: 15000,
            lowSpoolThreshold: 150,
            language: "es",
            companyLogoDataUrl: "",
            ownerPinHash: "",
            employeePinHash: ""
        },
        printers: [
            { id: 1, name: "Mi impresora FDM", watts: 150, cost: 2400000, lifespanHours: 4000 }
        ],
        filaments: [
            { id: 1, brand: "color", type: "PLA", colorName: "pink matte", colorHex: "#ec4899", initialWeight: 1000, remainingWeight: 1000, cost: 65000 },
            { id: 2, brand: "Anycubic PLA+", type: "PLA", colorName: "Negro", colorHex: "#1e293b", initialWeight: 1000, remainingWeight: 950, cost: 75000 },
            { id: 3, brand: "Anycubic PLA+", type: "PLA", colorName: "Blanco", colorHex: "#f8fafc", initialWeight: 1000, remainingWeight: 900, cost: 75000 }
        ],
        otherMaterials: [
            { id: 1, name: "Herraje para llavero", unit: "unidad", stock: 50, unitCost: 400, colorName: "Plateado", colorHex: "#cbd5e1" },
            { id: 2, name: "Lápiz HB", unit: "unidad", stock: 20, unitCost: 800, colorName: "Amarillo", colorHex: "#eab308" },
            { id: 3, name: "Hoja carta / bond", unit: "hoja", stock: 200, unitCost: 100, colorName: "Blanco", colorHex: "#f8fafc" }
        ],
        orders: [],
        expenses: []
    };

    // Respaldo integrado de recuperación (se usa solo si el navegador no tiene pedidos guardados).
    const embeddedBackupData = { orders: [] };

    const COLOR_PALETTE = [
        { name: "Negro", hex: "#0f172a", aliases: ["negro", "black", "oscuro", "carbon", "carbón", "mate negro"] },
        { name: "Blanco", hex: "#f8fafc", aliases: ["blanco", "white", "hueso", "marfil", "crema claro"] },
        { name: "Gris", hex: "#64748b", aliases: ["gris", "gray", "grey", "plata", "plateado", "ceniza", "acero"] },
        { name: "Rojo", hex: "#ef4444", aliases: ["rojo", "red", "carmin", "carmín", "escarlata", "fresa"] },
        { name: "Vino / Borgoña", hex: "#881337", aliases: ["vino", "burgundy", "borgoña", "granate", "guinda", "tinto"] },
        { name: "Naranja", hex: "#f97316", aliases: ["naranja", "orange", "mandarina", "zanahoria", "ambar", "ámbar"] },
        { name: "Coral / Salmón", hex: "#fb7185", aliases: ["coral", "salmon", "salmón", "durazno", "melocoton", "melocotón"] },
        { name: "Amarillo", hex: "#eab308", aliases: ["amarillo", "yellow", "canario", "limon", "limón", "mostaza", "dorado", "oro"] },
        { name: "Verde", hex: "#22c55e", aliases: ["verde", "green", "esmeralda", "lima", "bosque", "oliva"] },
        { name: "Verde Menta / Turquesa", hex: "#14b8a6", aliases: ["menta", "mint", "turquesa", "teal", "agua marina", "aguamarina", "cian"] },
        { name: "Azul", hex: "#3b82f6", aliases: ["azul", "blue", "cielo", "rey", "royal", "cobalt", "cobalto"] },
        { name: "Azul Marino", hex: "#1e3a8a", aliases: ["marino", "navy", "oscuro azul", "noche"] },
        { name: "Morado / Violeta", hex: "#8b5cf6", aliases: ["morado", "purple", "violeta", "violet", "lila", "lavanda", "uva"] },
        { name: "Fucsia / Magenta", hex: "#d946ef", aliases: ["fucsia", "fuchsia", "magenta", "chicle", "neon rosa"] },
        { name: "Rosado / Pink", hex: "#ec4899", aliases: ["rosado", "rosa", "pink", "pastel rosa", "rubor"] },
        { name: "Café / Marrón", hex: "#78350f", aliases: ["cafe", "café", "marron", "marrón", "brown", "chocolate", "madera", "wood", "canela"] },
        { name: "Beige / Arena", hex: "#d6c7b2", aliases: ["beige", "arena", "sand", "crema", "piel", "nude", "tostado"] }
    ];

    function hexToRgb(hex) {
        const clean = (hex || "#000000").replace("#", "");
        if (clean.length !== 6) return { r: 128, g: 128, b: 128 };
        return {
            r: parseInt(clean.substring(0, 2), 16),
            g: parseInt(clean.substring(2, 4), 16),
            b: parseInt(clean.substring(4, 6), 16)
        };
    }

    function findClosestPaletteColorByHex(hex) {
        const target = hexToRgb(hex);
        let best = COLOR_PALETTE[0];
        let bestDist = Infinity;
        COLOR_PALETTE.forEach(item => {
            const c = hexToRgb(item.hex);
            const dist = Math.sqrt(
                Math.pow(target.r - c.r, 2) +
                Math.pow(target.g - c.g, 2) +
                Math.pow(target.b - c.b, 2)
            );
            if (dist < bestDist) {
                bestDist = dist;
                best = item;
            }
        });
        return best;
    }

    function matchSimilarColor(searchInputId, colorInputId, nameInputId, hintId) {
        const qEl = document.getElementById(searchInputId);
        const colorEl = document.getElementById(colorInputId);
        const hintEl = hintId ? document.getElementById(hintId) : null;
        if (!qEl || !colorEl) return;

        const query = qEl.value.trim().toLowerCase();
        if (!query) {
            if (hintEl) hintEl.textContent = "";
            return;
        }

        let match = COLOR_PALETTE.find(item =>
            item.name.toLowerCase().includes(query) ||
            item.aliases.some(a => a.includes(query) || query.includes(a))
        );

        if (!match) {
            const firstChar = query[0];
            match = COLOR_PALETTE.find(item =>
                item.name.toLowerCase().startsWith(firstChar) ||
                item.aliases.some(a => a.startsWith(firstChar))
            );
        }

        if (match) {
            colorEl.value = match.hex;
            if (nameInputId) {
                const nameEl = document.getElementById(nameInputId);
                if (nameEl && (!nameEl.value.trim() || nameEl.dataset.autoFilled === "1")) {
                    nameEl.value = qEl.value.trim();
                    nameEl.dataset.autoFilled = "1";
                }
            }
            if (hintEl) {
                hintEl.innerHTML = `<span class="color-dot" style="background:${match.hex}; width:10px; height:10px;"></span> Color semejante encontrado: <strong>${match.name}</strong>`;
            }
        } else if (hintEl) {
            hintEl.textContent = "Sin coincidencia directa; ajusta la barra de color.";
        }
    }

    function onVisualColorPickerChange(colorInputId, nameInputId, hintId) {
        const colorEl = document.getElementById(colorInputId);
        const hintEl = hintId ? document.getElementById(hintId) : null;
        if (!colorEl) return;
        const closest = findClosestPaletteColorByHex(colorEl.value);
        if (nameInputId) {
            const nameEl = document.getElementById(nameInputId);
            if (nameEl && (!nameEl.value.trim() || nameEl.dataset.autoFilled === "1")) {
                nameEl.value = closest.name;
                nameEl.dataset.autoFilled = "1";
            }
        }
        if (hintEl) {
            hintEl.innerHTML = `<span class="color-dot" style="background:${closest.hex}; width:10px; height:10px;"></span> Tono semejante: <strong>${closest.name}</strong> (${colorEl.value})`;
        }
    }

    function mergeBackupRecords(backupRows, storedRows) {
        const merged = new Map();
        (Array.isArray(backupRows) ? backupRows : []).forEach((row, index) => {
            const key = row && row.id !== undefined ? String(row.id) : `backup-${index}`;
            merged.set(key, row);
        });
        (Array.isArray(storedRows) ? storedRows : []).forEach((row, index) => {
            const key = row && row.id !== undefined ? String(row.id) : `stored-${index}`;
            merged.set(key, row); // Los datos actuales del navegador tienen prioridad.
        });
        return Array.from(merged.values());
    }

    function loadStoredData() {
        // Versión en la nube: los datos llegan desde Supabase (cloud.js) antes de cargar este archivo.
        return normalizeAppData(window.TRIDEX_INITIAL_DATA || defaultData);
    }

    let appData = loadStoredData();
    let currentQuote = {};
    let editingOrderId = null;

    // Lista dinámica de colores en la calculadora
    let calcFilamentRows = [
        { filamentId: appData.filaments[0] ? appData.filaments[0].id : 1, costKg: appData.filaments[0] ? appData.filaments[0].cost : 65000, grams: 10 }
    ];

    // Desglose independiente de argollas, tinta, empaques y otros insumos de la cotización.
    let calcOtherCostRows = [];

    function saveData() {
        try {
            TridexCloud.save(appData);
        } catch (err) {
            console.warn("No se pudo guardar:", err);
        }
        updateAllViews();
    }

    function showToast(msg) {
        const t = document.getElementById("toast");
        t.textContent = msg;
        t.classList.add("show");
        setTimeout(() => t.classList.remove("show"), 2800);
    }

    function moneyDecimals() { return ["COP", "CLP", "PYG", "ARS", "CRC"].includes((appData.settings.currencyCode || "COP").toUpperCase()) ? 0 : 2; }
    function roundMoney(v) { const f = Math.pow(10, moneyDecimals()); return Math.round((Number(v) || 0) * f) / f; }
    function roundPrice(v) {
        const code = (appData.settings.currencyCode || "COP").toUpperCase();
        const step = { COP: 100, PYG: 1000, CLP: 10, ARS: 10, CRC: 10 }[code] || 0.01;
        return roundMoney(Math.ceil((Number(v) || 0) / step - 1e-9) * step);
    }
    function formatMoney(amount) {
        const code = (appData.settings.currencyCode || "COP").toUpperCase();
        const zero = ["COP", "CLP", "PYG", "ARS", "CRC"].includes(code);
        const moneyLocale = currentLanguage === "en" ? "en-US" : (code === "COP" ? "es-CO" : "es-419");
        let txt;
        try {
            txt = new Intl.NumberFormat(moneyLocale, { style: "currency", currency: code, currencyDisplay: "narrowSymbol", minimumFractionDigits: zero ? 0 : 2, maximumFractionDigits: zero ? 0 : 2 }).format(zero ? Math.round(amount || 0) : (amount || 0));
        } catch (e) {
            txt = "$ " + Math.round(amount || 0).toLocaleString(moneyLocale);
        }
        return txt + " " + code;
    }

    function toggleAddonBoxes() {
        const hasNfc = document.getElementById("calcHasNfc").checked;
        const hasResin = document.getElementById("calcHasResin").checked;

        document.getElementById("boxNfc").classList.toggle("active", hasNfc);
        document.getElementById("boxResin").classList.toggle("active", hasResin);
        calculateQuote();
    }

    // ==========================================
    // GESTIÓN DE MÚLTIPLES COLORES EN CALCULADORA
    // ==========================================
    function removeFilamentRow(idx) {
        if (calcFilamentRows.length <= 1) return;
        calcFilamentRows.splice(idx, 1);
        renderFilamentRows();
        calculateQuote();
    }

    function onFilamentRowSelect(idx, filId) {
        const idNum = Number(filId);
        const fil = appData.filaments.find(f => Number(f.id) === idNum);
        calcFilamentRows[idx].filamentId = idNum;
        if (fil) {
            calcFilamentRows[idx].costKg = fil.cost;
        }
        renderFilamentRows();
        calculateQuote();
    }

    function onFilamentRowCost(idx, val) {
        calcFilamentRows[idx].costKg = Number(val) || 0;
        calculateQuote();
    }

    function onFilamentRowGrams(idx, val) {
        calcFilamentRows[idx].grams = Number(val) || 0;
        calculateQuote();
    }

    function onPrinterSelectChange() {
        calculateQuote();
    }

    function escapeCostItemText(value) {
        return String(value === undefined || value === null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function addCalcOtherCostRow(source = "inventory", materialId = null, preset = null) {
        let row = preset ? { ...preset } : {
            id: Date.now() + Math.floor(Math.random() * 1000),
            materialId: null,
            source: source === "inventory" ? "inventory" : "custom",
            name: source === "inventory" ? "" : "Nuevo insumo",
            unit: "unidad",
            qty: 1,
            unitCost: 0
        };

        if (materialId !== null) {
            const material = (appData.otherMaterials || []).find(m => Number(m.id) === Number(materialId));
            if (material) {
                row.materialId = material.id;
                row.source = "inventory";
                row.name = material.name;
                row.unit = material.unit || "unidad";
                row.unitCost = Number(material.unitCost) || 0;
            }
        }
        calcOtherCostRows.push(row);
        renderCalcOtherCostRows();
        calculateQuote();
        const container = document.getElementById("calcOtherCostRowsContainer");
        if (container && container.lastElementChild) container.lastElementChild.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    function removeCalcOtherCostRow(index) {
        calcOtherCostRows.splice(index, 1);
        renderCalcOtherCostRows();
        calculateQuote();
    }

    function onCalcOtherCostSelect(index, value) {
        const row = calcOtherCostRows[index];
        if (!row) return;
        if (value === "__custom__") {
            row.source = "custom";
            row.materialId = null;
            row.name = row.name || "Insumo personalizado";
            row.unit = row.unit || "unidad";
        } else {
            const material = (appData.otherMaterials || []).find(m => String(m.id) === String(value));
            if (material) {
                row.source = "inventory";
                row.materialId = material.id;
                row.name = material.name;
                row.unit = material.unit || "unidad";
                row.unitCost = Number(material.unitCost) || 0;
            }
        }
        renderCalcOtherCostRows();
        calculateQuote();
    }

    function onCalcOtherCostName(index, value) {
        if (!calcOtherCostRows[index]) return;
        calcOtherCostRows[index].name = value;
        const summary = document.getElementById(`calcOtherCostTitle_${index}`);
        if (summary) summary.textContent = value.trim() || `Insumo ${index + 1}`;
    }

    function onCalcOtherCostQty(index, value) {
        if (!calcOtherCostRows[index]) return;
        calcOtherCostRows[index].qty = Math.max(0, Number(value) || 0);
        calculateQuote();
    }

    function onCalcOtherCostUnitCost(index, value) {
        if (!calcOtherCostRows[index]) return;
        calcOtherCostRows[index].unitCost = Math.max(0, Number(value) || 0);
        calculateQuote();
    }

    function renderCalcOtherCostRows() {
        renderSupplyCatalog();
        const container = document.getElementById("calcOtherCostRowsContainer");
        if (!container) return;
        const materials = appData.otherMaterials || [];
        if (!calcOtherCostRows.length) {
            container.innerHTML = '<div class="stat-sub" style="padding:0.35rem 0;">Todavía no has agregado insumos. Usa los botones para añadirlos.</div>';
            return;
        }

        container.innerHTML = calcOtherCostRows.map((row, index) => {
            const selectedMaterial = row.materialId === null || row.materialId === undefined ? "" : String(row.materialId);
            const options = [
                '<option value="">Seleccionar del inventario…</option>',
                ...materials.map(material => `<option value="${escapeCostItemText(material.id)}" ${selectedMaterial === String(material.id) ? "selected" : ""}>${escapeCostItemText(material.name)}${currentRole === "employee" ? "" : ` · ${escapeCostItemText(formatMoney(material.unitCost || 0))}/${escapeCostItemText(material.unit || "unidad")}`}</option>`),
                `<option value="__custom__" ${row.source === "custom" ? "selected" : ""}>Insumo personalizado</option>`
            ].join("");
            const lineTotal = (Number(row.qty) || 0) * (Number(row.unitCost) || 0);
            const title = escapeCostItemText(row.name || `Insumo ${index + 1}`);
            return `
                <details class="cost-item-card" open>
                    <summary>
                        <span class="cost-item-summary-title" id="calcOtherCostTitle_${index}">${title}</span>
                        <span class="cost-item-summary-total sensitive-finance" id="calcOtherCostSummary_${index}">${formatMoney(lineTotal)}</span>
                    </summary>
                    <div class="cost-item-fields">
                        <div class="form-group">
                            <label>Material / origen</label>
                            <select onchange="onCalcOtherCostSelect(${index}, this.value)">${options}</select>
                        </div>
                        <div class="form-group">
                            <label>Nombre del insumo</label>
                            <input type="text" value="${title}" placeholder="Ej. Argolla metálica" oninput="onCalcOtherCostName(${index}, this.value)">
                        </div>
                        <div class="form-group">
                            <label>Cantidad por unidad (${escapeCostItemText(row.unit || "und")})</label>
                            <input type="number" min="0" step="1" value="${Number(row.qty) || 0}" oninput="onCalcOtherCostQty(${index}, this.value)">
                        </div>
                        <div class="form-group sensitive-finance">
                            <label>Costo por unidad </label>
                            <input type="number" min="0" step="50" value="${Number(row.unitCost) || 0}" oninput="onCalcOtherCostUnitCost(${index}, this.value)">
                        </div>
                        <div class="form-group sensitive-finance">
                            <label>Subtotal</label>
                            <div class="cost-item-subtotal" id="calcOtherCostSubtotal_${index}">${formatMoney(lineTotal)}</div>
                        </div>
                        <div class="cost-item-actions">
                            <button type="button" class="btn btn-danger btn-sm" onclick="removeCalcOtherCostRow(${index})">🗑 Quitar insumo</button>
                        </div>
                    </div>
                </details>`;
        }).join("");
    }

    function updateCalcOtherCostsTotal() {
        const manualInput = document.getElementById("calcExtraManual");
        const manualCost = Math.max(0, Number(manualInput ? manualInput.value : 0) || 0);
        const rowsTotal = calcOtherCostRows.reduce((sum, row) => {
            const subtotal = (Math.max(0, Number(row.qty) || 0) * Math.max(0, Number(row.unitCost) || 0));
            return sum + subtotal;
        }, 0);
        const total = Math.round(manualCost + rowsTotal);
        const totalInput = document.getElementById("calcExtraCosts");
        const grandTotal = document.getElementById("calcOtherCostsGrandTotal");
        if (totalInput) totalInput.value = total;
        if (grandTotal) grandTotal.textContent = formatMoney(total);
        calcOtherCostRows.forEach((row, index) => {
            const subtotal = Math.round((Number(row.qty) || 0) * (Number(row.unitCost) || 0));
            const subtotalEl = document.getElementById(`calcOtherCostSubtotal_${index}`);
            const summaryEl = document.getElementById(`calcOtherCostSummary_${index}`);
            if (subtotalEl) subtotalEl.textContent = formatMoney(subtotal);
            if (summaryEl) summaryEl.textContent = formatMoney(subtotal);
        });
        return total;
    }

    function restoreCalcOtherCostRows(items) {
        calcOtherCostRows = Array.isArray(items) ? JSON.parse(JSON.stringify(items)) : [];
        renderCalcOtherCostRows();
    }

    function saveQuoteAsOrder() {
        if (editingOrderId === null && !TridexCloud.allow("orders")) return;
        calculateQuote();
        if (editingOrderId !== null) {
            const idx = appData.orders.findIndex(o => o.id === editingOrderId);
            if (idx !== -1) {
                const existingStatus = appData.orders[idx].status;
                const existingDate = appData.orders[idx].date;
                appData.orders[idx] = {
                    id: editingOrderId,
                    date: existingDate,
                    ...currentQuote,
                    status: existingStatus
                };
            }
            cancelEditOrderInCalculator(false);
            saveData();
            switchTab("pedidos");
            showToast("✅ Pedido actualizado correctamente");
        } else {
            const newOrder = {
                id: Date.now(),
                date: localDateISO(),
                ...currentQuote,
                status: "Cotizado"
            };
            appData.orders.unshift(newOrder);
            saveData();
            switchTab("pedidos");
            showToast("✅ Pedido guardado en Pedidos y Clientes");
        }
    }

    function cancelEditOrderInCalculator(notify = true) {
        editingOrderId = null;
        document.getElementById("editOrderBanner").classList.remove("active");
        const btnSave = document.getElementById("btnSaveQuoteOrder");
        btnSave.textContent = "✅ Guardar en Pedidos y Clientes";
        btnSave.className = "btn btn-accent";
        if (notify) showToast("Modo edición cancelado");
    }

    function openQuickEditModal(orderId) {
        const ord = appData.orders.find(o => o.id === orderId);
        if (!ord) return;
        document.getElementById("editModalOrderId").value = ord.id;
        document.getElementById("editModalClient").value = ord.client;
        document.getElementById("editModalProject").value = ord.project;
        document.getElementById("editModalQty").value = ord.quantity;
        document.getElementById("editModalGrams").value = ord.gramsTotal || 0;
        document.getElementById("editModalHours").value = ord.hoursTotal || 0;
        document.getElementById("editModalBaseCost").value = ord.baseCost || 0;
        document.getElementById("editModalTotalPrice").value = ord.totalPrice || 0;
        document.getElementById("quickEditModal").classList.add("active");
    }

    function closeQuickEditModal() {
        document.getElementById("quickEditModal").classList.remove("active");
    }

    function saveQuickEditModal() {
        const orderId = Number(document.getElementById("editModalOrderId").value);
        const ord = appData.orders.find(o => o.id === orderId);
        if (!ord) return;

        ord.client = document.getElementById("editModalClient").value.trim() || "Cliente General";
        ord.project = document.getElementById("editModalProject").value.trim() || "Proyecto 3D";
        ord.quantity = Math.max(1, Number(document.getElementById("editModalQty").value) || 1);
        ord.gramsTotal = Number(document.getElementById("editModalGrams").value) || 0;
        ord.hoursTotal = Number(document.getElementById("editModalHours").value) || 0;
        if (currentRole !== "employee") ord.baseCost = Number(document.getElementById("editModalBaseCost").value) || 0;
        ord.totalPrice = Number(document.getElementById("editModalTotalPrice").value) || 0;
        ord.profit = ord.totalPrice - ord.baseCost;

        closeQuickEditModal();
        saveData();
        showToast("✅ Cotización y pedido actualizados");
    }

    function openOrderInFullCalculatorFromModal() {
        const orderId = Number(document.getElementById("editModalOrderId").value);
        closeQuickEditModal();
        editOrderInCalculator(orderId);
    }

    function addManualOrder() {
        if (!requireOwner()) return;
        if (!TridexCloud.allow("orders")) return;
        const client = document.getElementById("manClient").value.trim() || "Cliente General";
        const project = document.getElementById("manProject").value.trim() || "Servicio de Impresión 3D";
        const quantity = Math.max(1, Number(document.getElementById("manQty").value) || 1);
        const baseCost = Number(document.getElementById("manCost").value) || 0;
        const totalPrice = Number(document.getElementById("manPrice").value) || 0;
        const profit = totalPrice - baseCost;

        appData.orders.unshift({
            id: Date.now(),
            date: localDateISO(),
            client,
            project,
            quantity,
            filamentId: appData.filaments[0] ? appData.filaments[0].id : 1,
            filamentName: "Registro Manual",
            gramsTotal: 10 * quantity,
            hoursTotal: 0.4 * quantity,
            baseCost,
            totalPrice,
            profit,
            status: "Cotizado"
        });
        document.getElementById("manClient").value = "";
        document.getElementById("manProject").value = "";
        saveData();
        showToast("✅ Pedido agregado correctamente");
    }

    function updateOrderStatus(orderId, newStatus) {
        const ord = appData.orders.find(o => o.id === orderId);
        if (ord) {
            ord.status = newStatus;
            saveData();
            showToast(`Estado actualizado a: ${newStatus}`);
        }
    }

    function deleteOrder(orderId) {
        if (!requireOwner()) return;
        if (editingOrderId === orderId) {
            cancelEditOrderInCalculator(false);
        }
        appData.orders = appData.orders.filter(o => o.id !== orderId);
        saveData();
        showToast("Pedido eliminado");
    }

    function deleteFilament(id) {
        if (!requireOwner()) return;
        if (appData.filaments.length <= 1) {
            showToast("⚠️ Debes mantener al menos un material en inventario");
            return;
        }
        appData.filaments = appData.filaments.filter(f => f.id !== id);
        saveData();
        renderFilamentRows();
    }

    function renderFinances() {
        if (currentRole === "employee") return;
        const dateFrom = (document.getElementById("filterDateFrom") && document.getElementById("filterDateFrom").value) || "";
        const dateTo = (document.getElementById("filterDateTo") && document.getElementById("filterDateTo").value) || "";
        const ordersList = Array.isArray(appData.orders) ? appData.orders : [];
        const expensesList = Array.isArray(appData.expenses) ? appData.expenses : [];

        const normalizeStatus = value => String(value || "").trim().toLocaleLowerCase("es-CO");
        const inSelectedPeriod = item => {
            const d = String((item && item.date) || "").slice(0, 10);
            if (dateFrom && d && d < dateFrom) return false;
            if (dateTo && d && d > dateTo) return false;
            return true;
        };
        const sumAmount = list => list.reduce((sum, item) => sum + (Number(item && item.amount) || 0), 0);

        const delivered = ordersList.filter(o =>
            o && normalizeStatus(o.status) === "entregado" && inSelectedPeriod(o)
        );
        const active = ordersList.filter(o => {
            const status = normalizeStatus(o && o.status);
            return o && status !== "entregado" && status !== "cancelado" && inSelectedPeriod(o);
        });

        // Se usan los costos guardados por pedido para respetar cotizaciones históricas.
        const totalRev = delivered.reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);
        const totalProdCost = delivered.reduce((sum, o) => sum + (Number(o.baseCost) || 0), 0);

        const filteredExpenses = expensesList.filter(e => e && inSelectedPeriod(e));
        const inventoryPurchases = sumAmount(filteredExpenses.filter(e => {
            const category = normalizeStatus(e.category);
            return category.includes("filamentos") || category.includes("resina") || category.includes("chips nfc") || category.includes("insumos");
        }));
        const ownerWithdrawals = sumAmount(filteredExpenses.filter(e =>
            normalizeStatus(e.category).includes("sueldo propio")
        ));
        const payrollExpenses = sumAmount(filteredExpenses.filter(e => {
            const category = normalizeStatus(e.category);
            return category.includes("nómina") || category.includes("nomina");
        }));

        // Las compras para inventario y los retiros del dueño se muestran aparte:
        // no se descuentan otra vez del resultado operativo.
        const operatingExpenses = sumAmount(filteredExpenses.filter(e => {
            const category = normalizeStatus(e.category);
            const isInventoryPurchase = category.includes("filamentos") || category.includes("resina") || category.includes("chips nfc") || category.includes("insumos");
            const isOwnerWithdrawal = category.includes("sueldo propio");
            return !isInventoryPurchase && !isOwnerWithdrawal;
        }));
        const allRecordedExpenses = sumAmount(filteredExpenses);
        const netProfit = totalRev - totalProdCost - operatingExpenses;
        const marginPct = totalRev > 0 ? Math.round((netProfit / totalRev) * 100) : 0;
        const pendingRev = active.reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);
        const cashAfterOutflows = totalRev - totalProdCost - operatingExpenses - inventoryPurchases - ownerWithdrawals;

        const payrollEl = document.getElementById("finPayrollSummary");
        if (payrollEl) {
            payrollEl.textContent = `💼 Nómina de trabajadores en periodo: ${formatMoney(payrollExpenses)}`;
        }

        let breakdownMaterial = 0;
        let breakdownEnergy = 0;
        let breakdownMachine = 0;
        let breakdownFail = 0;
        let breakdownLabor = 0;
        let breakdownNfc = 0;
        let breakdownResin = 0;
        let breakdownExtra = 0;

        delivered.forEach(o => {
            // v15: los pedidos nuevos guardan su desglose exacto de costos.
            if (o.costBreakdown && typeof o.costBreakdown === "object") {
                const b = o.costBreakdown;
                const parts = ["material", "energy", "machine", "fail", "labor", "nfc", "resin", "extra"].map(k => Number(b[k]) || 0);
                const diff = (Number(o.baseCost) || 0) - parts.reduce((a, v) => a + v, 0);
                breakdownMaterial += parts[0]; breakdownEnergy += parts[1]; breakdownMachine += parts[2]; breakdownFail += parts[3];
                breakdownLabor += parts[4]; breakdownNfc += parts[5]; breakdownResin += parts[6];
                breakdownExtra += parts[7] + (Math.abs(diff) > 0.5 ? diff : 0);
                return;
            }
            const p = o.calcParams || {};
            const qty = Math.max(1, Number(o.quantity) || 1);
            const hoursTotal = Number(o.hoursTotal) || 0;

            // 1. Material
            let matOrderCost = 0;
            if (Array.isArray(p.filamentRows) && p.filamentRows.length > 0) {
                const purge = Number(p.weightPurge) || 0;
                p.filamentRows.forEach((row, idx) => {
                    const extraPurge = idx === 0 ? purge : 0;
                    const gramsTotal = ((Number(row.grams) || 0) + extraPurge) * qty;
                    matOrderCost += (gramsTotal / 1000) * (Number(row.costKg) || 0);
                });
            } else if (Array.isArray(o.filamentsUsed) && o.filamentsUsed.length > 0) {
                o.filamentsUsed.forEach(fu => {
                    matOrderCost += ((Number(fu.gramsTotal) || 0) / 1000) * (Number(fu.costKg) || 0);
                });
            } else {
                const gramsTotal = Number(o.gramsTotal) || 0;
                const costKg = Number(p.filamentCostKg) || 65000;
                matOrderCost = (gramsTotal / 1000) * costKg;
            }

            // 2. Energía y 3. Depreciación de máquina
            const printers = Array.isArray(appData.printers) ? appData.printers : [];
            const printer = printers.find(pr => Number(pr.id) === Number(p.printerId))
                || printers[0]
                || { watts: 180, cost: 2000000, lifespanHours: 4000 };
            const watts = Number(printer.watts) || 180;
            const kwhRate = Number(appData.settings && appData.settings.kwhCost) || 950;
            let engOrderCost = ((watts / 1000) * hoursTotal) * kwhRate;
            const depHourly = (Number(printer.cost) || 0) / (Number(printer.lifespanHours) || 4000);
            let machOrderCost = depHourly * hoursTotal;

            // 4. Merma / fallos
            const failRate = Number(p.failRate) || 0;
            let failOrderCost = (matOrderCost + engOrderCost + machOrderCost) * (failRate / 100);

            // 5. Mano de obra
            const designHours = Number(p.designHours) || 0;
            const postMinutes = Number(p.postMinutes) || 0;
            const designRate = Number(appData.settings && appData.settings.designRate) || 25000;
            const laborRate = Number(appData.settings && appData.settings.laborRate) || 15000;
            let laborOrderCost = (designHours * designRate) + (((postMinutes * qty) / 60) * laborRate);

            // 6. NFC
            let nfcOrderCost = 0;
            if (p.hasNfc) {
                const nfcCount = Math.max(1, Number(p.nfcCount) || 1);
                const nfcUnitCost = Number(p.nfcUnitCost) || 0;
                nfcOrderCost = (nfcCount * nfcUnitCost) * qty;
            }

            // 7. Resina A+B
            let resinOrderCost = 0;
            if (p.hasResin) {
                const resinGrams = Number(p.resinGrams) || 0;
                const resinCostKg = Number(p.resinCostKg) || 0;
                const resinMinutes = Number(p.resinMinutes) || 0;
                const resinSupplies = Number(p.resinSupplies) || 0;
                resinOrderCost = (((resinGrams * qty) / 1000) * resinCostKg)
                    + (((resinMinutes * qty) / 60) * laborRate)
                    + (resinSupplies * qty);
            }

            // 8. Otros insumos
            const extraCosts = Number(p.extraCosts) || 0;
            let extraOrderCost = extraCosts * qty;

            // Ajuste para que el desglose histórico coincida con el costo guardado.
            const sumCalcComponents = matOrderCost + engOrderCost + machOrderCost + failOrderCost
                + laborOrderCost + nfcOrderCost + resinOrderCost + extraOrderCost;
            const savedBaseCost = Number(o.baseCost) || 0;
            if (savedBaseCost > 0) {
                const diff = savedBaseCost - sumCalcComponents;
                if (Math.abs(diff) > 0.5) {
                    if (!o.calcParams) {
                        matOrderCost = 0;
                        engOrderCost = 0;
                        machOrderCost = 0;
                        failOrderCost = 0;
                        laborOrderCost = 0;
                        nfcOrderCost = 0;
                        resinOrderCost = 0;
                        extraOrderCost = savedBaseCost;
                    } else {
                        extraOrderCost = Math.max(0, extraOrderCost + diff);
                    }
                }
            }

            breakdownMaterial += matOrderCost;
            breakdownEnergy += engOrderCost;
            breakdownMachine += machOrderCost;
            breakdownFail += failOrderCost;
            breakdownLabor += laborOrderCost;
            breakdownNfc += nfcOrderCost;
            breakdownResin += resinOrderCost;
            breakdownExtra += extraOrderCost;
        });

        const rMat = Math.round(breakdownMaterial);
        const rEng = Math.round(breakdownEnergy);
        const rMach = Math.round(breakdownMachine);
        const rFail = Math.round(breakdownFail);
        const rLab = Math.round(breakdownLabor);
        const rNfc = Math.round(breakdownNfc);
        const rRes = Math.round(breakdownResin);
        const rExt = Math.round(breakdownExtra);
        const sumShownRubros = rMat + rEng + rMach + rFail + rLab + rNfc + rRes + rExt;

        const detailEl = document.getElementById("finCostBreakdownDetail");
        if (detailEl) {
            detailEl.innerHTML = `Material: ${formatMoney(rMat)} • Energía: ${formatMoney(rEng)} • Máquina: ${formatMoney(rMach)} • Merma: ${formatMoney(rFail)} • Mano de obra: ${formatMoney(rLab)} • NFC: ${formatMoney(rNfc)} • Resina: ${formatMoney(rRes)} • Otros insumos: ${formatMoney(rExt)}<br><strong style="color:var(--text-main);">Suma rubros: ${formatMoney(sumShownRubros)}</strong><br><span style="color:var(--text-muted);">Gastos operativos: ${formatMoney(operatingExpenses)} • Compras para inventario (aparte): ${formatMoney(inventoryPurchases)} • Retiros del dueño (aparte): ${formatMoney(ownerWithdrawals)}</span>`;
        }

        const setText = (id, value) => {
            const el = document.getElementById(id);
            if (el) el.textContent = value;
        };
        setText("finTotalRevenue", formatMoney(totalRev));
        setText("finDeliveredCount", `${delivered.length} pedidos entregados (en periodo)`);
        setText("finTotalCost", formatMoney(totalProdCost));
        setText("finNetProfit", formatMoney(netProfit));
        setText("finAvgMargin", `Margen operativo: ${marginPct}%`);
        setText("finPendingRevenue", formatMoney(pendingRev));
        setText("finPendingCount", `${active.length} pedidos en proceso/cotizados`);
        setText("finOperatingExpenses", formatMoney(operatingExpenses));
        setText("finInventoryPurchases", formatMoney(inventoryPurchases));
        setText("finOwnerWithdrawals", formatMoney(ownerWithdrawals));
        setText("finAllExpenses", formatMoney(allRecordedExpenses));
        setText("finCashAfterOutflows", formatMoney(cashAfterOutflows));

        const expBody = document.getElementById("expensesTableBody");
        if (expBody) {
            expBody.innerHTML = "";
            filteredExpenses.forEach(e => {
                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td>${e.date || ""}</td>
                    <td>${e.description || ""}</td>
                    <td>${e.category || ""}</td>
                    <td style="color:var(--danger); font-weight:600;">-${formatMoney(Number(e.amount) || 0)}</td>
                    <td><button type="button" class="btn btn-danger btn-sm" onclick="deleteExpense(${Number(e.id) || 0})">🗑️</button></td>
                `;
                expBody.appendChild(tr);
            });
        }
    }

    function resetDateFilter() {
        document.getElementById("filterDateFrom").value = "";
        document.getElementById("filterDateTo").value = "";
        renderFinances();
        showToast("Filtro de fechas limpiado");
    }

    function toggleExpenseInventoryPanel() {
        const cat = document.getElementById("expCategory").value;
        const panel = document.getElementById("expInventoryPanel");
        const filBox = document.getElementById("expFilModeBox");
        const otherBox = document.getElementById("expOtherMatModeBox");
        const lbl = document.getElementById("expInvCheckboxLabel");
        if (!panel) return;

        const isFilamentCat = cat === "Filamentos, Resina y Chips NFC";
        const isOtherCat = cat === "Otros" || cat === "Insumos y accesorios";

        if (!isFilamentCat && !isOtherCat) {
            panel.style.display = "none";
            return;
        }

        panel.style.display = "block";
        if (isFilamentCat) {
            if (lbl) lbl.textContent = "🧵 Agregar automáticamente al Inventario de Filamentos";
            if (filBox) filBox.style.display = "block";
            if (otherBox) otherBox.style.display = "none";
            populateExpenseInventoryTargets();
            toggleExpInvFields();
        } else {
            if (lbl) lbl.textContent = "📦 Agregar automáticamente a Otros Materiales (herraje, lápiz, hoja, etc.)";
            if (filBox) filBox.style.display = "none";
            if (otherBox) otherBox.style.display = "block";
            populateExpenseOtherMatTargets();
            toggleExpInvFields();
        }
    }

    function toggleExpInvFields() {
        const checked = document.getElementById("expAddToInventory").checked;
        const container = document.getElementById("expInvFieldsContainer");
        if (container) {
            container.style.display = checked ? "block" : "none";
        }
    }

    function toggleExpInvNewFields() {
        const target = document.getElementById("expInvTarget").value;
        const newFields = document.getElementById("expInvNewFields");
        if (newFields) {
            newFields.style.display = target === "NEW" ? "grid" : "none";
        }
    }

    function toggleExpOtherNewFields() {
        const target = document.getElementById("expOtherMatTarget").value;
        const isNew = target === "NEW";
        const unitGrp = document.getElementById("expOtherMatUnitGroup");
        const nameGrp = document.getElementById("expOtherMatNameGroup");
        if (unitGrp) unitGrp.style.display = isNew ? "flex" : "none";
        if (nameGrp) nameGrp.style.display = isNew ? "flex" : "none";
    }

    function populateExpenseInventoryTargets() {
        const sel = document.getElementById("expInvTarget");
        if (!sel) return;
        const prev = sel.value || "NEW";
        sel.innerHTML = `<option value="NEW">➕ Crear nueva bobina / material</option>`;
        appData.filaments.forEach(f => {
            const opt = document.createElement("option");
            opt.value = String(f.id);
            opt.textContent = `🔄 Recargar stock: ${f.brand} (${f.colorName}) - ${f.remainingWeight}g disp.`;
            sel.appendChild(opt);
        });
        if ([...sel.options].some(o => o.value === prev)) {
            sel.value = prev;
        } else {
            sel.value = "NEW";
        }
        toggleExpInvNewFields();
    }

    function populateExpenseOtherMatTargets() {
        const sel = document.getElementById("expOtherMatTarget");
        if (!sel) return;
        const prev = sel.value || "NEW";
        sel.innerHTML = `<option value="NEW">➕ Crear nuevo insumo (herraje, lápiz, hoja...)</option>`;
        (appData.otherMaterials || []).forEach(m => {
            const opt = document.createElement("option");
            opt.value = String(m.id);
            opt.textContent = `🔄 Sumar stock: ${m.name} (${m.stock} ${m.unit} disp.)`;
            sel.appendChild(opt);
        });
        if ([...sel.options].some(o => o.value === prev)) {
            sel.value = prev;
        } else {
            sel.value = "NEW";
        }
        toggleExpOtherNewFields();
    }

    function addExpense() {
        if (!requireOwner()) return;
        const desc = document.getElementById("expDescription").value.trim();
        const cat = document.getElementById("expCategory").value;
        const amount = Number(document.getElementById("expAmount").value) || 0;
        if (!desc || amount <= 0) {
            showToast("⚠️ Ingresa descripción y monto válido");
            return;
        }

        const isFilamentCat = cat === "Filamentos, Resina y Chips NFC";
        const isOtherCat = cat === "Otros" || cat === "Insumos y accesorios";
        const shouldAddInv = (isFilamentCat || isOtherCat) && document.getElementById("expAddToInventory") && document.getElementById("expAddToInventory").checked;
        let toastMsg = "Gasto registrado";

        appData.expenses.unshift({
            id: Date.now(),
            date: localDateISO(),
            description: desc,
            category: cat,
            amount
        });

        if (shouldAddInv && isFilamentCat) {
            const grams = Math.max(1, Number(document.getElementById("expInvGrams").value) || 1000);
            const costPerKg = Math.round((amount / grams) * 1000);
            const target = document.getElementById("expInvTarget").value;

            if (target === "NEW") {
                const brand = document.getElementById("expInvBrand").value.trim() || desc;
                const type = document.getElementById("expInvType").value;
                const colorName = document.getElementById("expInvColorName").value.trim() || findClosestPaletteColorByHex(document.getElementById("expInvColorHex").value).name;
                const colorHex = document.getElementById("expInvColorHex").value;

                appData.filaments.push({
                    id: Date.now() + 1,
                    brand,
                    type,
                    colorName,
                    colorHex,
                    initialWeight: grams,
                    remainingWeight: grams,
                    cost: costPerKg
                });
                toastMsg = `✅ Gasto registrado y agregado al inventario (${grams}g)`;
            } else {
                const fil = appData.filaments.find(f => Number(f.id) === Number(target));
                if (fil) {
                    fil.remainingWeight += grams;
                    if (fil.remainingWeight > fil.initialWeight) {
                        fil.initialWeight = fil.remainingWeight;
                    }
                    fil.cost = costPerKg;
                    toastMsg = `✅ Gasto registrado y +${grams}g recargados a ${fil.brand} (${fil.colorName})`;
                }
            }

            document.getElementById("expInvBrand").value = "";
            document.getElementById("expInvColorName").value = "";
            document.getElementById("expInvColorSearch").value = "";
            document.getElementById("expInvGrams").value = 1000;
        } else if (shouldAddInv && isOtherCat) {
            const qty = Math.max(1, Number(document.getElementById("expOtherMatQty").value) || 1);
            const unitCost = Math.round(amount / qty);
            const target = document.getElementById("expOtherMatTarget").value;

            if (!Array.isArray(appData.otherMaterials)) appData.otherMaterials = [];

            if (target === "NEW") {
                const name = document.getElementById("expOtherMatName").value.trim() || desc;
                const unit = document.getElementById("expOtherMatUnit").value || "unidad";
                appData.otherMaterials.push({
                    id: Date.now() + 2,
                    name,
                    unit,
                    stock: qty,
                    unitCost,
                    colorName: "",
                    colorHex: "#94a3b8",
                    category: inferSupplyCategory(name),
                    minStock: 5
                });
                toastMsg = `✅ Gasto registrado y "${name}" guardado en inventario (${qty} ${unit})`;
            } else {
                const mat = appData.otherMaterials.find(m => Number(m.id) === Number(target));
                if (mat) {
                    mat.stock = (Number(mat.stock) || 0) + qty;
                    mat.unitCost = unitCost;
                    toastMsg = `✅ Gasto registrado y +${qty} ${mat.unit} sumados a ${mat.name}`;
                }
            }

            document.getElementById("expOtherMatName").value = "";
            document.getElementById("expOtherMatQty").value = 10;
        }

        document.getElementById("expDescription").value = "";
        document.getElementById("expAmount").value = 0;
        saveData();
        if (shouldAddInv) {
            renderFilamentRows();
            populateExpenseInventoryTargets();
            populateExpenseOtherMatTargets();
            populateCalcOtherMaterials();
        }
        showToast(toastMsg);
    }

    function deleteExpense(id) {
        if (!requireOwner()) return;
        appData.expenses = appData.expenses.filter(e => e.id !== id);
        saveData();
    }



    // ==================== v14: ACCESOS, ROLES, IDIOMA Y LOGO ====================
    let currentRole = null;
    let currentLanguage = (appData.settings && appData.settings.language) || "es";
    let i18nObserver = null;

    const I18N_ES_EN = {
        "Gestiona cotizaciones, pedidos, inventario y finanzas de tu taller de impresión 3D.": "Manage quotes, orders, inventory and finances for your 3D printing workshop.",
        "Cotizador": "Quote builder", "Pedidos": "Orders", "Inventario": "Inventory", "Finanzas": "Finances", "Configuración": "Settings",
        "Tip visual": "Design note", "Si luego quieres, también puedo dejarte una versión clara o una versión con colores más sobrios para marca premium.": "The interface is designed for a refined, premium workshop experience.",
        "¡Hola! Bienvenido a tu negocio de impresión 3D": "Welcome to your 3D printing business",
        "Ahora la interfaz tiene una paleta más limpia y moderna. Además, el nombre de la empresa se puede editar directamente desde aquí.": "Manage your workshop from one place. You can edit your company name and logo here.",
        "Nombre de la empresa": "Company name", "💾 Guardar": "💾 Save", "Escribe el nombre de tu empresa": "Enter your company name",
        "El nombre y el logo aparecen en el sistema.": "Your company name and logo appear throughout the app.",
        "▧ Cargar logo": "▧ Upload logo", "Quitar logo": "Remove logo", "Idioma / Language": "Language / Idioma",
        "🔒 Cambiar usuario": "🔒 Switch user", "📊 Exportar Pedidos": "📊 Export orders", "💾 Guardar Copia": "💾 Backup data", "📂 Cargar Copia": "📂 Restore backup",
        "Flujo de trabajo": "Workflow", "Cotiza más rápido": "Quote faster", "Calcula materiales, tiempos, resina y NFC en un solo lugar.": "Calculate materials, time, resin and NFC in one place.",
        "Control": "Control", "Inventario conectado": "Connected inventory", "Descuenta gramos del material y revisa stock con menos fricción.": "Track material usage and check stock more easily.",
        "Más claridad visual": "Clearer insights", "Revisa ventas, costos y utilidad con una interfaz más limpia.": "Review sales, costs and profit in a cleaner interface.",
        "Banner de Modo Edición": "Edit mode banner", "✏️ Modo Edición Activo:": "✏️ Edit mode active:", "Estás modificando la cotización del pedido": "You are editing the quote for order",
        "❌ Cancelar Edición": "❌ Cancel editing", "Señal / Alerta de Stock Insuficiente en Cotización": "Low-stock warning in quote", "Formulario de Entrada": "Input form",
        "1. Datos del Proyecto y Pieza": "1. Project and item details", "Limpiar": "Clear", "Nombre de la Pieza / Proyecto": "Item / project name", "Cliente": "Customer", "Cantidad de Unidades": "Quantity",
        "SECCIÓN 2: MULTICOLOR": "SECTION 2: MULTICOLOR", "2. Material, Multicolor y Tiempo de Impresión": "2. Material, multicolor and print time", "➕ Agregar Color": "➕ Add color",
        "Purga Multicolor / Torre Limpieza (g)": "Multicolor purge / cleaning tower (g)", "% Margen de Fallos / Merma": "% Failure / waste allowance", "Impresora Utilizada": "Printer used", "Tiempo Impresión (Horas)": "Print time (hours)", "Tiempo Impresión (Minutos)": "Print time (minutes)",
        "SECCIÓN 3: ESPECIALES NFC Y RESINA EPÓXICA": "SECTION 3: NFC AND EPOXY RESIN OPTIONS", "3. Opciones Especiales: ¿Lleva NFC o Resina Epóxica (A+B)?": "3. Special options: NFC or epoxy resin (A+B)?",
        "📲 ¿Lleva Chip(s) NFC programados? (Llaveros / Stands Redes / Airbnb)": "📲 Include programmed NFC chip(s)? (Keychains / social stands / Airbnb)", "Tecnología NFC": "NFC technology", "Chips NFC por cada unidad": "NFC chips per unit", "Tu costo por Chip NFC ": "Your cost per NFC chip", "Cargo extra al cliente por NFC ": "Extra NFC charge to customer",
        "✨ ¿Lleva recubrimiento en Resina Epóxica (2 Componentes A+B)?": "✨ Add epoxy resin coating (two-part A+B)?", "Efecto Cristal / Doming": "Crystal / doming effect", "Gramos de mezcla (A+B) por unidad": "Resin mix grams (A+B) per unit", "Costo Kit 1Kg Resina A+B ": "1 kg epoxy resin kit cost", "Tiempo aplicación y curado (Min/und)": "Application and curing time (min/unit)", "Consumibles (Vasito/Guantes/Palito $)": "Consumables (cup/gloves/stick)", "Plus de Valor Estético / Riesgo (por und)": "Aesthetic / risk premium (per unit)",
        "4. Mano de Obra General y Margen del Negocio": "4. General labor and business margin", "Diseño / Modelado 3D (Horas)": "3D design / modeling (hours)", "Post-Proceso Impresión 3D (Minutos)": "3D print post-processing (minutes)", "Desglose de otros insumos": "Other supplies breakdown", "Agrega cada material por separado. El subtotal se calcula con cantidad × costo unitario.": "Add each material separately. Subtotals are calculated as quantity × unit cost.", "＋ Desde inventario": "＋ From inventory", "＋ Insumo manual": "＋ Manual item",
        "Costo manual adicional por unidad ": "Additional manual cost per unit", "Otros insumos por unidad ": "Other supplies per unit", "Los insumos seleccionados no descuentan existencias automáticamente; aquí se calcula su costo para la cotización.": "Selected supplies do not automatically reduce stock; their cost is calculated here for the quote.", "Costo por unidad:": "Cost per unit:", "Margen de Ganancia sobre Costos (%)": "Markup on costs (%)", "Descuento Especial (%)": "Special discount (%)", "IVA / Impuesto (%)": "VAT / tax (%)",
        "Panel de Resultado y Desglose": "Results and breakdown", "Resumen de Cotización": "Quote summary", "Precio de Venta Total Sugerido": "Suggested total sale price", "Ganancia Neta: $0": "Net profit: $0", "Precio por unidad: $0": "Price per unit: $0",
        "🧵 Costo de Filamentos (": "🧵 Filament cost (", "g totales)": "g total)", "⚡ Consumo Eléctrico (": "⚡ Electricity usage (", "🛠️ Desgaste / Depreciación de Máquina": "🛠️ Machine wear / depreciation", "⚠️ Reserva por Riesgo de Fallo / Merma": "⚠️ Failure / waste reserve", "🎨 Diseño 3D y Mano de Obra General": "🎨 3D design and general labor", "📲 Costo Base Chips NFC (": "📲 NFC chip base cost (", "✨ Costo Base Resina Epóxica A+B (": "✨ Epoxy resin A+B base cost (", "No aplica": "Not applicable", "📦 Otros Insumos (Argollas, Impresión, Empaque)": "📦 Other supplies (rings, printing, packaging)", "Costo Base Total de Producción": "Total production cost", "💎 Plus Comercial NFC + Acabado Resina": "💎 NFC + resin finish add-on", "📈 Utilidad Neta Total del Negocio": "📈 Total business net profit", "🧾 Impuestos / IVA": "🧾 Taxes / VAT",
        "✅ Guardar en Pedidos y Clientes": "✅ Save to orders and customers", "📲 Copiar Cotización para WhatsApp": "📲 Copy quote for WhatsApp", "🖨️ Imprimir / Guardar PDF de Cotización": "🖨️ Print / save quote PDF",
        "➕ Registrar Pedido Rápido Manualmente": "➕ Add order manually", "Proyecto / Pieza": "Project / item", "Cantidad": "Quantity", "Costo Producción ": "Production cost", "Precio de Venta ": "Sale price", "➕ Agregar Pedido": "➕ Add order", "📋 Historial y Control de Pedidos y Clientes": "📋 Order and customer history", "Buscar cliente o pieza...": "Search customer or item...", "Todos los estados": "All statuses", "Cotizado": "Quoted", "En Impresión": "Printing", "Post-procesado": "Post-processed", "Listo para Entrega": "Ready for pickup", "Listo": "Ready", "Entregado": "Delivered", "Cancelado": "Cancelled", "TODOS": "ALL",
        "Fecha": "Date", "Proyecto / Especiales": "Project / add-ons", "Cant.": "Qty.", "Colores / Peso": "Colors / weight", "Tiempo": "Time", "Costo Prod.": "Production cost", "Precio Venta": "Sale price", "Ganancia": "Profit", "Estado": "Status", "Acciones": "Actions", "Fecha Desde": "From date", "Fecha Hasta": "To date",
        "Agregar Nueva Bobina / Resina": "Add new spool / resin", "Nombre / Marca": "Name / brand", "Tipo de Material": "Material type", "PLA / PLA+": "PLA / PLA+", "ABS / ASA": "ABS / ASA", "TPU (Flexible)": "TPU (Flexible)", "Wood PLA / Fibra / Silk": "Wood PLA / fiber / silk", "Resina Epóxica (2 Componentes)": "Epoxy resin (two-part)", "Resina UV": "UV resin", "Nombre del Color": "Color name", "Color Visual (Busca el semejante)": "Visual color (find a match)", "Peso Inicial Bobina/Kit (g)": "Initial spool / kit weight (g)", "Peso Actual Restante (g)": "Remaining weight (g)", "Costo por Bobina/Kg ": "Spool / kg cost", "➕ Agregar al Inventario": "➕ Add to inventory", "Bobinas y Materiales en Stock": "Spools and materials in stock", "Material": "Material", "Tipo": "Type", "Costo/Kg": "Cost/kg", "Stock Restante": "Remaining stock", "Acciones": "Actions",
        "🔩 Argollas e Insumos (Agregar por Lote o Individual)": "🔩 Rings and supplies (add individually or in batches)", "➕ Agregar Insumo": "➕ Add supply", "💾 Guardar Insumos al Inventario": "💾 Save supplies to inventory", "🧮 Llevar Costo a Calculadora": "🧮 Send cost to quote builder", "📦 Argollas e Insumos en Stock": "📦 Rings and supplies in stock", "Insumo": "Supply", "Stock": "Stock", "Costo/Und": "Cost/unit", "Ajuste Rápido": "Quick adjustment", "Acción": "Action",
        "Resumen financiero del periodo seleccionado. Los colores ahora priorizan lectura y contraste.": "Financial summary for the selected period.", "Ventas Totales (Entregados)": "Total sales (delivered)", "pedidos entregados": "delivered orders", "Costos de Producción": "Production costs", "Material:": "Material:", "Energía:": "Energy:", "Máquina:": "Machine:", "Merma:": "Waste:", "Mano de obra:": "Labor:", "NFC:": "NFC:", "Resina:": "Resin:", "Otros insumos:": "Other supplies:", "Ganancia Operativa Real": "Actual operating profit", "Margen operativo:": "Operating margin:", "En Proceso / Por Cobrar": "In progress / awaiting payment", "pedidos activos": "active orders", "Gastos Operativos": "Operating expenses", "Total de gastos registrados:": "Total recorded expenses:", "No incluye compras de inventario ni retiros del dueño en la utilidad.": "Inventory purchases and owner withdrawals are excluded from profit.", "Compras de Inventario": "Inventory purchases", "Filamento, resina y chips NFC; se separan para no duplicar costos": "Filament, resin and NFC chips; separated to avoid double-counting costs", "Retiros del Dueño": "Owner withdrawals", "Se muestran aparte del gasto operativo": "Shown separately from operating expenses", "Resultado tras compras y retiros": "Result after purchases and withdrawals", "Ventas menos producción, gastos operativos, compras y retiros registrados": "Sales minus production, operating expenses, purchases and recorded withdrawals", "🔍 Filtrar Ganancias y Estadísticas por Fecha": "🔍 Filter profit and statistics by date", "Ver Todo (Sin Filtro)": "View all (no filter)", "Registrar Gasto Operativo, Sueldo Propio o Pago a Trabajadores": "Record operating expense, owner pay or employee payment", "Sueldos y Nómina en periodo:": "Payroll for selected period:", "Concepto del Gasto": "Expense description", "Categoría": "Category", "💼 Sueldo Propio (Retiro del Dueño)": "💼 Owner pay (owner withdrawal)", "👷 Nómina / Pago a Trabajadores": "👷 Payroll / employee payment", "🧵 Filamentos, Resina y Chips NFC": "🧵 Filament, resin and NFC chips", "🛠️ Repuestos y Mantenimiento": "🛠️ Parts and maintenance", "📣 Publicidad y Redes": "📣 Advertising and social media", "💻 Software / Modelos STL": "💻 Software / STL models", "📦 Otros": "📦 Other", "Monto ": "Amount", "➕ Registrar Gasto": "➕ Record expense", "Panel automático para agregar gasto al inventario (Filamentos o Otros Materiales)": "Automatic panel to add purchases to inventory (filament or other materials)", "🧵 Agregar automáticamente al Inventario de Filamentos": "🧵 Automatically add to filament inventory", "Sincronización Automática": "Automatic sync", "Sub-modo Filamentos": "Filament mode", "¿A dónde sumar el material?": "Where should the material be added?", "Gramos Totales Comprados (g)": "Total grams purchased (g)", "Marca / Nombre (Opcional)": "Brand / name (optional)", "Color Visual (Busca semejante)": "Visual color (find a match)", "Sub-modo Otros Materiales (Herraje, Lápiz, Hoja, etc.)": "Other materials mode (hardware, pencil, paper, etc.)", "¿A qué insumo sumar?": "Which supply should be updated?", "Cantidad Comprada": "Quantity purchased", "Unidad": "Unit", "Unidad (und)": "Unit (ea)", "Hoja": "Sheet", "Paquete": "Pack", "Metro (m)": "Meter (m)", "Gramo (g)": "Gram (g)", "Mililitro (ml)": "Milliliter (ml)", "Nombre del Insumo (Opcional)": "Supply name (optional)", "Concepto": "Description", "Monto": "Amount",
        "Parámetros del Negocio y Tarifas Base": "Business settings and base rates", "Moneda de tus precios": "Currency for your prices", "Nombre de tu Empresa 3D": "Your 3D company name", "Símbolo / Moneda": "Currency symbol", "Costo Energía Eléctrica (por kWh)": "Electricity cost (per kWh)", "Tarifa Hora Diseño 3D (por hora)": "3D design hourly rate (per hour)", "Tarifa Hora Post-Proceso (por hora)": "Post-processing hourly rate (per hour)", "Alerta Bobina Baja (gramos)": "Low spool alert (grams)", "💾 Guardar Configuración General": "💾 Save general settings", "Mis Impresoras 3D": "My 3D printers", "Modelo de Impresora": "Printer model", "Consumo Promedio (Watts)": "Average power (watts)", "Costo de la Máquina ": "Machine cost", "Vida Útil Estimada (Horas)": "Estimated lifespan (hours)", "➕ Agregar Impresora": "➕ Add printer", "Impresora": "Printer", "Consumo": "Power", "Depreciación / Hora": "Depreciation / hour",
        "✏️ Editar Pedido / Ajustar Precio Manualmente": "✏️ Edit order / adjust price manually", "Peso Total (gramos)": "Total weight (grams)", "Tiempo Total (Horas)": "Total time (hours)", "Costo Base Producción ": "Base production cost", "Precio Final de Venta ": "Final sale price", "🧮 Recalcular Colores / NFC / Resina": "🧮 Recalculate colors / NFC / resin", "Cancelar": "Cancel", "💾 Guardar Cambios": "💾 Save changes", "Acción completada": "Action completed",
        "No hay pedidos que coincidan con el filtro actual.": "No orders match the current filter.", "Nombre o Empresa": "Name or company", "Todavía no has agregado insumos. Usa los botones para añadirlos.": "You have not added any supplies yet. Use the buttons to add them.", "Material / origen": "Material / source", "Nombre del insumo": "Supply name", "Cantidad por unidad": "Quantity per unit", "Costo por unidad ": "Cost per unit", "Subtotal": "Subtotal", "Seleccionar del inventario…": "Select from inventory…", "Insumo personalizado": "Custom supply", "Precio unitario": "Unit price", " und)": " units)", "Del Inventario": "From inventory", "Costo/Kg ": "Cost/kg", "Gramos (x1 und)": "Grams (x1 unit)", "Operación": "Operations", "Seguimiento del taller": "Workshop tracking", "Organiza pedidos, tiempos y materiales desde un solo lugar.": "Organize orders, timelines and materials in one place.", "Aún no hay otros materiales registrados.": "No other supplies have been registered yet.", "Costo por unidad": "Cost per unit", "Por acabarse (comprar)": "Running low (reorder)", "Color semejante encontrado:": "Similar color found:", "Sin coincidencia directa; ajusta la barra de color.": "No exact match; adjust the color picker.", "Tono semejante:": "Similar shade:", "Pedido eliminado": "Order deleted", "Modo edición cancelado": "Edit mode cancelled", "Estado actualizado a:": "Status updated to:", "🧵 Material agregado al inventario": "🧵 Material added to inventory", "⚠️ Debes mantener al menos un material en inventario": "⚠️ Keep at least one material in inventory", "🖨️ Impresora agregada": "🖨️ Printer added", "⚠️ Debes mantener al menos una impresora": "⚠️ Keep at least one printer", "⚠️ Ingresa descripción y monto válido": "⚠️ Enter a description and a valid amount", "Gasto registrado": "Expense recorded", "⚙️ Configuración actualizada": "⚙️ Settings updated", "🏷️ Nombre de empresa actualizado": "🏷️ Company name updated", "📲 Cotización copiada para pegar en WhatsApp": "📲 Quote copied for WhatsApp", "💾 Copia restaurada": "💾 Backup restored", "Esta sección está reservada para el propietario.": "This section is restricted to the owner.",
        "Acceso privado al sistema del taller.": "Private access to the workshop system.", "Configurar accesos": "Set up access", "Crea un PIN para ti como propietario y otro para el empleado. Usa códigos diferentes.": "Create one PIN for yourself as owner and another for the employee. Use different codes.", "PIN del propietario (mínimo 4 caracteres)": "Owner PIN (at least 4 characters)", "PIN del empleado (mínimo 4 caracteres)": "Employee PIN (at least 4 characters)", "Nuevo PIN propietario": "New owner PIN", "Nuevo PIN empleado": "New employee PIN", "Guardar accesos y entrar": "Save access PINs and enter", "Iniciar sesión": "Sign in", "Tipo de acceso": "Access type", "Empleado / Employee": "Employee", "Propietario / Owner": "Owner", "PIN de acceso": "Access PIN", "Escribe tu PIN": "Enter your PIN", "Entrar al sistema": "Enter the system", "Nota de privacidad:": "Privacy note:", "este PIN oculta módulos dentro de este archivo local. No sustituye cuentas seguras en un servidor; alguien con acceso al HTML, al navegador o al respaldo podría saltarse la restricción.": "this PIN hides modules inside this local file. It is not a replacement for secure server accounts; anyone with access to the HTML, browser or backup could bypass the restriction.", "Accesos y permisos de empleados": "Employee access and permissions", "Cambia los PIN de acceso. El perfil Empleado puede cotizar, gestionar pedidos y revisar inventario, pero no ve finanzas, gastos ni costos internos.": "Change access PINs. The Employee role can create quotes, manage orders and check inventory, but cannot view finances, expenses or internal costs.", "Nuevo PIN del propietario": "New owner PIN", "Nuevo PIN del empleado": "New employee PIN", "Dejar vacío para mantenerlo": "Leave blank to keep current PIN", "🔐 Actualizar PIN y permisos": "🔐 Update PINs and permissions", "Protección local de interfaz, no seguridad empresarial. Para ocultar los datos de verdad incluso ante inspección técnica, se necesita iniciar sesión con usuarios separados y permisos en un servidor.": "Local interface protection, not enterprise-grade security. To truly protect data even from technical inspection, use separate accounts and server-side permissions."
    };


    // Extend the dictionary with short dynamic labels used in generated rows and notices.
    Object.assign(I18N_ES_EN, {
        "Buscar cliente o pieza...": "Search customer or item...", "Nombre del cliente": "Customer name", "Ej. Llavero Multicolor": "e.g. Multicolor keychain", "Ej. Anycubic PLA+, eSUN PETG": "e.g. Anycubic PLA+, eSUN PETG",
        "Escribir color (ej. rojo, azul, menta, coral)...": "Enter a color (e.g. red, blue, mint, coral)...", "Color...": "Color...", "Ej. Negro Mate, Rojo, Blanco": "e.g. Matte black, red, white",
        "＋ Insumo manual": "＋ Manual supply", "Costo/Und ": "Cost/unit",
        "No hay pedidos que coincidan con el filtro actual.": "No orders match the current filter.", "Nombre o Empresa": "Name or company", "Todavía no has agregado insumos. Usa los botones para añadirlos.": "You have not added any supplies yet. Use the buttons to add them.", "Material / origen": "Material / source", "Nombre del insumo": "Supply name", "Cantidad por unidad": "Quantity per unit", "Costo por unidad ": "Cost per unit", "Subtotal": "Subtotal", "Seleccionar del inventario…": "Select from inventory…", "Insumo personalizado": "Custom supply", "Precio unitario": "Unit price", " und)": " units)", "Del Inventario": "From inventory", "Costo/Kg ": "Cost/kg", "Gramos (x1 und)": "Grams (x1 unit)", "Operación": "Operations", "Seguimiento del taller": "Workshop tracking", "Organiza pedidos, tiempos y materiales desde un solo lugar.": "Organize orders, timelines and materials in one place.", "Aún no hay otros materiales registrados.": "No other supplies have been registered yet.",
        "Sueldos y Nómina en periodo:": "Payroll for selected period:", "💼 Nómina de trabajadores en periodo:": "💼 Employee payroll for selected period:",
        "⚠️ Ingresa descripción y monto válido": "⚠️ Enter a description and a valid amount", "Pedido cargado en la calculadora para editar": "Order loaded into the quote builder for editing",
        "🧵 Se descontaron": "🧵 Deducted", "🧵 Descontado:": "🧵 Deducted:", "Pedido eliminado": "Order deleted", "Gasto registrado": "Expense recorded",
        "Agregado al inventario": "Added to inventory", "Color semejante encontrado:": "Similar color found:", "Sin coincidencia directa; ajusta la barra de color.": "No exact match; adjust the color picker.",
        "Disponible": "Available", "Por acabarse": "Running low", "Sin stock": "Out of stock", "Aún no hay bobinas registradas.": "No spools have been registered yet.", "No hay materiales disponibles en el inventario.": "No materials are available in inventory.", "Ningún pedido registrado todavía.": "No orders have been registered yet.", "Todos": "All", "Todos los estados": "All statuses", "Ver Todo (Sin Filtro)": "View all (no filter)", "Nuevo": "New", "unidad": "unit", "hoja": "sheet", "paquete": "pack", "metro": "meter", "gramo": "gram", "ml": "ml"
    });

    function translateTextNode(node) {
        if (!node || !node.parentElement || node.parentElement.closest("script,style,textarea,input,[data-no-translate]")) return;
        const current = node.nodeValue || "";
        if (node.__i18nOriginal === undefined || (node.__i18nLast !== undefined && current !== node.__i18nLast)) {
            node.__i18nOriginal = current;
        }
        const original = node.__i18nOriginal;
        const leading = (original.match(/^\s*/) || [""])[0];
        const trailing = (original.match(/\s*$/) || [""])[0];
        let core = original.slice(leading.length, original.length - trailing.length);
        if (currentLanguage === "en") {
            if (I18N_ES_EN[core]) {
                core = I18N_ES_EN[core];
            } else {
                const keys = Object.keys(I18N_ES_EN).filter(k => k.length >= 12 || k.endsWith(":") || (k.startsWith(" ") && k.length >= 5)).sort((a,b) => b.length-a.length);
                for (const key of keys) {
                    if (core.includes(key)) core = core.split(key).join(I18N_ES_EN[key]);
                }
            }
        }
        const next = leading + core + trailing;
        node.__i18nLast = next;
        if (node.nodeValue !== next) node.nodeValue = next;
    }

    // Guarda los textos de ayuda originales (español) antes de cualquier traducción.
    document.querySelectorAll("[placeholder]").forEach(el => { const v = el.getAttribute("placeholder"); if (v && v !== "null" && !el.dataset.phEs) el.dataset.phEs = v; });

    function translateElementAttributes(el) {
        if (!el || el.nodeType !== 1 || el.closest("[data-no-translate]")) return;
        ["placeholder", "title", "aria-label"].forEach(attr => {
            if (!el.hasAttribute(attr)) return;
            if (!el.__i18nAttrs) el.__i18nAttrs = {};
            const current = el.getAttribute(attr);
            const state = el.__i18nAttrs[attr] || { original: current, last: undefined };
            if (state.last !== undefined && current !== state.last && current && current !== "null") state.original = current;
            if (attr === "placeholder" && el.dataset && el.dataset.phEs) state.original = el.dataset.phEs;
            if (!state.original || state.original === "null") state.original = (el.dataset && el.dataset.phEs) || "";
            let next = state.original;
            if (currentLanguage === "en") next = I18N_ES_EN[state.original] || state.original;
            state.last = next;
            el.__i18nAttrs[attr] = state;
            if (current !== next) el.setAttribute(attr, next);
        });
    }

    function translateSubtree(root) {
        if (!root) return;
        if (root.nodeType === 3) { translateTextNode(root); return; }
        if (root.nodeType === 1) translateElementAttributes(root);
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
                if (!node.parentElement || node.parentElement.closest("script,style,textarea,input,[data-no-translate]")) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
            }
        });
        let node;
        while ((node = walker.nextNode())) translateTextNode(node);
        if (root.querySelectorAll) root.querySelectorAll("[placeholder],[title],[aria-label]").forEach(translateElementAttributes);
    }

    function applyTranslations() {
        document.documentElement.lang = currentLanguage === "en" ? "en" : "es";
        const languageSelect = document.getElementById("languageSelect");
        if (languageSelect) languageSelect.value = currentLanguage;
        translateSubtree(document.body);
        document.title = currentLanguage === "en" ? "PrintLedger | Quotes, Orders & Inventory" : "PrintLedger | Cotizaciones e Inventario";
    }

    function setLanguage(language) {
        currentLanguage = language === "en" ? "en" : "es";
        appData.settings.language = currentLanguage;
        try { TridexCloud.save(appData); } catch (e) {}
        applyTranslations();
        updateAllViews();
        applyTranslations();
    }

    function hashAccessPin(pin) {
        const value = "gestor3d-local-access-v14::" + String(pin || "");
        if (window.crypto && window.crypto.subtle && window.TextEncoder) {
            return window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)).then(buffer =>
                Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2,"0")).join("")
            );
        }
        let hash = 2166136261;
        for (let i=0; i<value.length; i++) { hash ^= value.charCodeAt(i); hash = Math.imul(hash, 16777619); }
        return Promise.resolve("fallback-" + (hash >>> 0).toString(16));
    }

    function setAccessGateMode(mode) {
        const overlay = document.getElementById("accessOverlay");
        const setup = document.getElementById("accessSetupPanel");
        const login = document.getElementById("accessLoginPanel");
        const error = document.getElementById("accessGateError");
        if (overlay) overlay.style.display = "flex";
        if (setup) setup.style.display = mode === "setup" ? "block" : "none";
        if (login) login.style.display = mode === "login" ? "block" : "none";
        if (error) error.textContent = "";
        const company = document.getElementById("accessCompanyName");
        if (company) company.textContent = appData.settings.businessName || "3D Studio";
        const roleSelect = document.getElementById("accessRole");
        if (roleSelect) {
            const employeeOption = roleSelect.querySelector('option[value="employee"]');
            if (employeeOption) employeeOption.disabled = !appData.settings.employeePinHash;
            if (!appData.settings.employeePinHash) roleSelect.value = "owner";
        }
    }

    async function initAccessControl() {
        const appRoot = document.getElementById("appRoot");
        if (appRoot) appRoot.style.display = "none";
        // La cuenta en la nube ya está validada: sin PIN configurado se entra como propietario.
        if (!appData.settings.ownerPinHash || !TridexCloud.limits().employees) enterApp("owner");
        else setAccessGateMode("login");
    }

    async function setupAccessCredentials() {
        const ownerPin = (document.getElementById("setupOwnerPin").value || "").trim();
        const employeePin = (document.getElementById("setupEmployeePin").value || "").trim();
        const error = document.getElementById("accessGateError");
        if (ownerPin.length < 4 || employeePin.length < 4) { error.textContent = currentLanguage === "en" ? "Both PINs must have at least 4 characters." : "Ambos PIN deben tener al menos 4 caracteres."; return; }
        if (ownerPin === employeePin) { error.textContent = currentLanguage === "en" ? "Use different PINs for owner and employee." : "Usa PIN diferentes para propietario y empleado."; return; }
        appData.settings.ownerPinHash = await hashAccessPin(ownerPin);
        appData.settings.employeePinHash = await hashAccessPin(employeePin);
        document.getElementById("setupOwnerPin").value = "";
        document.getElementById("setupEmployeePin").value = "";
        saveData();
        enterApp("owner");
    }

    async function loginToApp() {
        const role = document.getElementById("accessRole").value;
        const pin = (document.getElementById("accessPin").value || "").trim();
        const expected = role === "owner" ? appData.settings.ownerPinHash : appData.settings.employeePinHash;
        const error = document.getElementById("accessGateError");
        if (!expected) { error.textContent = currentLanguage === "en" ? "This access profile has not been configured." : "Este perfil de acceso no está configurado."; return; }
        const enteredHash = await hashAccessPin(pin);
        if (enteredHash !== expected) { error.textContent = currentLanguage === "en" ? "Incorrect PIN. Try again." : "PIN incorrecto. Inténtalo de nuevo."; return; }
        document.getElementById("accessPin").value = "";
        enterApp(role);
    }

    function enterApp(role) {
        currentRole = role === "employee" ? "employee" : "owner";
        const overlay = document.getElementById("accessOverlay");
        const appRoot = document.getElementById("appRoot");
        if (overlay) overlay.style.display = "none";
        if (appRoot) appRoot.style.display = "grid";
        const badge = document.getElementById("roleBadge");
        if (badge) badge.textContent = currentRole === "owner" ? (currentLanguage === "en" ? "OWNER" : "PROPIETARIO") : (currentLanguage === "en" ? "EMPLOYEE" : "EMPLEADO");
        applyRolePermissions();
        if (currentRole === "employee") {
            document.querySelectorAll(".tab-content").forEach(el => el.classList.remove("active"));
            document.getElementById("tab-calculadora").classList.add("active");
            document.querySelectorAll(".tab-btn").forEach(el => el.classList.remove("active"));
            const firstTab = document.querySelector('.tab-btn[data-tab="calculadora"]');
            if (firstTab) firstTab.classList.add("active");
            setText("pageTitle", getPageMeta("calculadora")[0]);
            setText("pageSubtitle", getPageMeta("calculadora")[1]);
        }
        updateAllViews();
    }

    function lockApp() {
        if (!appData.settings.ownerPinHash || !TridexCloud.limits().employees) {
            if (TridexCloud.allow("employees")) showToast(currentLanguage === "en" ? "Set up the owner and employee PINs in Settings first." : "Primero crea los PIN de propietario y empleado en Configuración.");
            return;
        }
        currentRole = null;
        const appRoot = document.getElementById("appRoot");
        if (appRoot) appRoot.style.display = "none";
        const pin = document.getElementById("accessPin");
        if (pin) pin.value = "";
        setAccessGateMode("login");
    }

    function requireOwner() {
        if (currentRole === "owner") return true;
        showToast(currentLanguage === "en" ? "Owner access required." : "Se requiere acceso de propietario.");
        return false;
    }

    function applyRolePermissions() {
        const isEmployee = currentRole === "employee";
        document.body.classList.toggle("employee-mode", isEmployee);
        const badge = document.getElementById("roleBadge");
        if (badge && currentRole) badge.textContent = isEmployee ? (currentLanguage === "en" ? "EMPLOYEE" : "EMPLEADO") : (currentLanguage === "en" ? "OWNER" : "PROPIETARIO");
        if (isEmployee) {
            const finance = document.getElementById("tab-finanzas");
            const settings = document.getElementById("tab-configuracion");
            if (finance) finance.classList.remove("active");
            if (settings) settings.classList.remove("active");
        }
        const sensitiveIds = ["calcNfcUnitCost","calcNfcClientExtra","calcResinCostKg","calcResinSupplies","calcResinClientExtra","calcExtraManual","calcExtraCosts","calcProfitMargin","calcDiscount","calcTax","manCost","editModalBaseCost","invCost","calcResinPrintCostL","calcResinIpaCostL","calcResinPlateSupplies","calcStickerSheetCost","supUnitCost"];
        sensitiveIds.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                const group = el.closest(".form-group");
                if (group) group.classList.add("sensitive-finance");
            }
        });
        const otherCostGroups = document.querySelectorAll("#otherMatRowsContainer .form-group:nth-child(2)");
        otherCostGroups.forEach(el => el.classList.add("sensitive-finance"));
        const manualOrderCard = document.querySelector("#tab-pedidos .card:first-child");
        if (manualOrderCard) manualOrderCard.classList.add("owner-only");
    }

    async function saveAccessCredentials() {
        if (!requireOwner()) return;
        if (!TridexCloud.allow("employees")) return;
        const ownerPin = (document.getElementById("cfgOwnerPinNew").value || "").trim();
        const employeePin = (document.getElementById("cfgEmployeePinNew").value || "").trim();
        if (!ownerPin && !employeePin) { showToast(currentLanguage === "en" ? "Enter at least one new PIN." : "Escribe al menos un PIN nuevo."); return; }
        if ((ownerPin && ownerPin.length < 4) || (employeePin && employeePin.length < 4)) { showToast(currentLanguage === "en" ? "PINs must have at least 4 characters." : "Los PIN deben tener al menos 4 caracteres."); return; }
        if (ownerPin) appData.settings.ownerPinHash = await hashAccessPin(ownerPin);
        if (employeePin) appData.settings.employeePinHash = await hashAccessPin(employeePin);
        document.getElementById("cfgOwnerPinNew").value = "";
        document.getElementById("cfgEmployeePinNew").value = "";
        saveData();
        showToast(currentLanguage === "en" ? "Access PINs updated." : "PIN de acceso actualizados.");
    }

    function syncCompanyLogoUI() {
        const logo = appData.settings.companyLogoDataUrl || "";
        const img = document.getElementById("companyLogoImg");
        const mark = document.getElementById("defaultLogoMark");
        if (img) {
            if (logo) { img.src = logo; img.style.display = "block"; }
            else { img.removeAttribute("src"); img.style.display = "none"; }
        }
        if (mark) mark.style.display = logo ? "none" : "block";
    }

    function handleCompanyLogoUpload(event) {
        if (!requireOwner()) return;
        if (!TridexCloud.allow("logo")) { if (event && event.target) event.target.value = ""; return; }
        const file = event && event.target && event.target.files ? event.target.files[0] : null;
        if (!file) return;
        if (!file.type || !file.type.startsWith("image/")) { showToast(currentLanguage === "en" ? "Choose an image file." : "Selecciona un archivo de imagen."); return; }
        if (file.size > 8 * 1024 * 1024) { showToast(currentLanguage === "en" ? "The image must be smaller than 8 MB." : "La imagen debe pesar menos de 8 MB."); return; }
        const reader = new FileReader();
        reader.onload = function(e) {
            const source = new Image();
            source.onload = function() {
                const max = 560;
                const scale = Math.min(1, max / Math.max(source.width, source.height));
                const canvas = document.createElement("canvas");
                canvas.width = Math.max(1, Math.round(source.width * scale));
                canvas.height = Math.max(1, Math.round(source.height * scale));
                const ctx = canvas.getContext("2d");
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
                let dataUrl = canvas.toDataURL("image/webp", 0.86);
                if (!dataUrl || dataUrl.length < 50) dataUrl = canvas.toDataURL("image/png");
                appData.settings.companyLogoDataUrl = dataUrl;
                syncCompanyLogoUI();
                try { TridexCloud.save(appData); }
                catch (err) { showToast(currentLanguage === "en" ? "Logo shown for this session, but could not be saved. Try a smaller image." : "El logo se muestra en esta sesión, pero no pudo guardarse. Prueba con una imagen más pequeña."); return; }
                showToast(currentLanguage === "en" ? "Company logo updated." : "Logo de empresa actualizado.");
                event.target.value = "";
            };
            source.onerror = () => showToast(currentLanguage === "en" ? "Could not read this image." : "No se pudo leer esta imagen.");
            source.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    function removeCompanyLogo() {
        if (!requireOwner()) return;
        appData.settings.companyLogoDataUrl = "";
        try { TridexCloud.save(appData); } catch (e) {}
        syncCompanyLogoUI();
        showToast(currentLanguage === "en" ? "Company logo removed." : "Logo eliminado.");
    }

    function initBilingualUI() {
        applyTranslations();
        if (i18nObserver) i18nObserver.disconnect();
        i18nObserver = new MutationObserver(records => {
            records.forEach(record => {
                if (record.type === "characterData") translateTextNode(record.target);
                record.addedNodes && record.addedNodes.forEach(node => translateSubtree(node));
            });
        });
        i18nObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
    }


    function syncBusinessNameUI() {
        const businessName = (appData && appData.settings && appData.settings.businessName) ? appData.settings.businessName : "Mi Estudio 3D";
        const headerEl = document.getElementById("headerBusinessName");
        const sidebarEl = document.getElementById("sidebarBusinessName");
        const cfgEl = document.getElementById("cfgBusinessName");
        const topbarEl = document.getElementById("topbarBusinessNameInput");
        if (headerEl) headerEl.textContent = businessName;
        if (sidebarEl) sidebarEl.textContent = businessName;
        if (cfgEl) cfgEl.value = businessName;
        if (topbarEl && topbarEl.value !== businessName) topbarEl.value = businessName;
        const accessName = document.getElementById("accessCompanyName");
        if (accessName) accessName.textContent = businessName;
    }

    function saveBusinessNameInline() {
        if (!requireOwner()) return;
        const input = document.getElementById("topbarBusinessNameInput");
        if (!input) return;
        appData.settings.businessName = input.value.trim() || "Mi Estudio 3D";
        const cfgEl = document.getElementById("cfgBusinessName");
        if (cfgEl) cfgEl.value = appData.settings.businessName;
        saveData();
        renderSettings();
        syncBusinessNameUI();
        showToast("🏷️ Nombre de empresa actualizado");
    }

    function deletePrinter(id) {
        if (!requireOwner()) return;
        if (appData.printers.length <= 1) {
            showToast("⚠️ Debes mantener al menos una impresora");
            return;
        }
        appData.printers = appData.printers.filter(p => p.id !== id);
        saveData();
        populatePrinterSelect();
    }

    function exportOrdersCSV() {
        if (!requireOwner()) return;
        const headers = ["Fecha", "Cliente", "Proyecto", "Cantidad", "Materiales", "Gramos_Totales", "Horas", "Costo_Base", "Precio_Venta", "Ganancia", "Estado"];
        const rows = appData.orders.map(o => {
            const matStr = (o.filamentsUsed && o.filamentsUsed.length > 0)
                ? o.filamentsUsed.map(f => `${f.filamentName} (${f.gramsTotal}g)`).join(" + ")
                : o.filamentName;
            return [
                o.date, `"${o.client}"`, `"${o.project}"`, o.quantity, `"${matStr}"`, o.gramsTotal, o.hoursTotal, o.baseCost, o.totalPrice, o.profit, o.status
            ];
        });
        const csvLines = [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
        const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + csvLines;
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "pedidos_negocio_3d_multicolor.csv");
        document.body.appendChild(link);
        link.click();
        link.remove();
    }

    function exportBackupJSON() {
        if (!requireOwner()) return;
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(appData, null, 2));
        const link = document.createElement("a");
        link.setAttribute("href", dataStr);
        link.setAttribute("download", "respaldo_negocio_3d_colombia.json");
        document.body.appendChild(link);
        link.click();
        link.remove();
    }

    function importBackupJSON(event) {
        if (!requireOwner()) return;
        const inputEl = event && event.target ? event.target : document.getElementById("importFile");
        const file = inputEl && inputEl.files ? inputEl.files[0] : null;
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(e) {
            let imported = null;
            try {
                let rawText = String(e.target.result || "").replace(/^\uFEFF/, "").trim();
                const firstBrace = rawText.indexOf("{");
                const lastBrace = rawText.lastIndexOf("}");
                if (firstBrace !== -1 && lastBrace !== -1 && lastBrace >= firstBrace) {
                    rawText = rawText.slice(firstBrace, lastBrace + 1);
                }
                imported = JSON.parse(rawText);
            } catch (parseErr) {
                console.error("Error de sintaxis JSON:", parseErr);
                showToast("⚠️ Error leyendo el texto del JSON: " + parseErr.message);
                return;
            }

            if (!imported || typeof imported !== "object" || Array.isArray(imported)) {
                showToast("⚠️ El archivo no contiene un objeto de respaldo válido");
                return;
            }

            try {
                let mergedSettings = Object.assign({}, defaultData.settings, appData.settings || {}, imported.settings || {});
                if (mergedSettings.lowSpoolThreshold === undefined) {
                    mergedSettings.lowSpoolThreshold = 150;
                }
                appData = {
                    settings: mergedSettings,
                    printers: Array.isArray(imported.printers) && imported.printers.length > 0
                        ? imported.printers
                        : JSON.parse(JSON.stringify(defaultData.printers)),
                    filaments: Array.isArray(imported.filaments) && imported.filaments.length > 0
                        ? imported.filaments
                        : JSON.parse(JSON.stringify(defaultData.filaments)),
                    otherMaterials: Array.isArray(imported.otherMaterials)
                        ? imported.otherMaterials
                        : JSON.parse(JSON.stringify(defaultData.otherMaterials)),
                    orders: Array.isArray(imported.orders) ? imported.orders : [],
                    expenses: Array.isArray(imported.expenses) ? imported.expenses : []
                };
                appData.clients = Array.isArray(imported.clients) ? imported.clients : [];
                appData = normalizeAppData(appData);
                if (appData.filaments[0]) {
                    calcFilamentRows = [{
                        filamentId: appData.filaments[0].id,
                        costKg: appData.filaments[0].cost || 65000,
                        grams: 10
                    }];
                }
                if (document.getElementById("filterDateFrom")) document.getElementById("filterDateFrom").value = "";
                if (document.getElementById("filterDateTo")) document.getElementById("filterDateTo").value = "";

                try {
                    TridexCloud.save(appData);
                    
                } catch (e) {}

                const safeCall = (fnName) => {
                    try {
                        if (typeof window[fnName] === "function") window[fnName]();
                    } catch (stepErr) {
                        console.error("Error en " + fnName + ":", stepErr);
                    }
                };

                safeCall("populatePrinterSelect");
                safeCall("renderFilamentRows");
                safeCall("initOtherMatDraftRows");
                safeCall("renderOtherMatRows");
                safeCall("renderSettings");
                safeCall("syncBusinessNameUI");
                safeCall("syncCompanyLogoUI");
                safeCall("renderOrders");
                safeCall("renderInventory");
                safeCall("renderOtherMaterials");
                safeCall("renderFinances");
                safeCall("populateExpenseInventoryTargets");
                safeCall("populateExpenseOtherMatTargets");
                safeCall("populateCalcOtherMaterials");
                safeCall("calculateQuote");
                safeCall("updateAllViews");

                if (inputEl) inputEl.value = "";
                showToast(`✅ Copia restaurada (${appData.orders.length} pedidos, ${appData.expenses.length} gastos)`);
            } catch (uiErr) {
                console.error("Error actualizando vistas tras importar:", uiErr);
                showToast("⚠️ Error al cargar vistas: " + uiErr.message);
            }
        };
        reader.readAsText(file, "UTF-8");
    }

    let otherMatDraftRows = [];

    function initOtherMatDraftRows() {
        const list = appData.otherMaterials || [];
        const first = list[0] || { id: 1, unitCost: 400, unit: "unidad" };
        otherMatDraftRows = [
            { materialId: first.id, unitCost: first.unitCost || 400, qty: 10, unit: first.unit || "unidad" }
        ];
    }

    function renderOtherMatRows() {
        const container = document.getElementById("otherMatRowsContainer");
        if (!container) return;
        if (!Array.isArray(otherMatDraftRows) || otherMatDraftRows.length === 0) {
            initOtherMatDraftRows();
        }
        container.innerHTML = "";
        const list = appData.otherMaterials || [];

        otherMatDraftRows.forEach((row, idx) => {
            const div = document.createElement("div");
            div.className = "filament-row";

            let optionsHtml = "";
            list.forEach(m => {
                const selected = Number(m.id) === Number(row.materialId) ? "selected" : "";
                optionsHtml += `<option value="${m.id}" ${selected}>${m.name} (${m.colorName || m.unit}) - ${m.stock} ${m.unit} disp.</option>`;
            });

            div.innerHTML = `
                <div class="form-group">
                    <label>Insumo / Argolla ${idx + 1} (Del Inventario)</label>
                    <select onchange="onOtherMatRowSelect(${idx}, this.value)">
                        ${optionsHtml}
                    </select>
                </div>
                <div class="form-group sensitive-finance">
                    <label>Costo/Und </label>
                    <input type="number" value="${row.unitCost}" min="0" step="50" oninput="onOtherMatRowCost(${idx}, this.value)">
                </div>
                <div class="form-group">
                    <label>Cantidad (${row.unit || "und"})</label>
                    <input type="number" value="${row.qty}" min="1" step="1" oninput="onOtherMatRowQty(${idx}, this.value)">
                </div>
                <div class="form-group">
                    ${otherMatDraftRows.length > 1
                        ? `<button type="button" class="btn btn-danger btn-sm" style="height:40px;" title="Quitar este insumo" onclick="removeOtherMatRow(${idx})">✖</button>`
                        : `<div style="height:40px; width:36px;"></div>`
                    }
                </div>
            `;
            container.appendChild(div);
        });
    }

    function addOtherMatRow() {
        const list = appData.otherMaterials || [];
        if (list.length === 0) return;
        const nextMat = list[otherMatDraftRows.length % list.length] || list[0];
        otherMatDraftRows.push({
            materialId: nextMat.id,
            unitCost: nextMat.unitCost || 400,
            qty: 10,
            unit: nextMat.unit || "unidad"
        });
        renderOtherMatRows();
    }

    function removeOtherMatRow(idx) {
        if (otherMatDraftRows.length <= 1) return;
        otherMatDraftRows.splice(idx, 1);
        renderOtherMatRows();
    }

    function onOtherMatRowSelect(idx, matIdStr) {
        const idNum = Number(matIdStr);
        const mat = (appData.otherMaterials || []).find(m => Number(m.id) === idNum);
        otherMatDraftRows[idx].materialId = idNum;
        if (mat) {
            otherMatDraftRows[idx].unitCost = mat.unitCost || 0;
            otherMatDraftRows[idx].unit = mat.unit || "unidad";
        }
        renderOtherMatRows();
    }

    function onOtherMatRowCost(idx, val) {
        otherMatDraftRows[idx].unitCost = Number(val) || 0;
    }

    function onOtherMatRowQty(idx, val) {
        otherMatDraftRows[idx].qty = Math.max(0, Number(val) || 0);
    }

    function saveOtherMatRowsToInventory() {
        if (!Array.isArray(appData.otherMaterials)) appData.otherMaterials = [];
        let addedCount = 0;
        otherMatDraftRows.forEach(row => {
            const qty = Math.max(1, Number(row.qty) || 1);
            const cost = Math.max(0, Number(row.unitCost) || 0);
            const mat = appData.otherMaterials.find(m => Number(m.id) === Number(row.materialId));
            if (mat) {
                mat.stock = (Number(mat.stock) || 0) + qty;
                mat.unitCost = cost;
                addedCount++;
            }
        });
        saveData();
        renderOtherMatRows();
        populateExpenseOtherMatTargets();
        populateCalcOtherMaterials();
        showToast(`✅ Se sumaron ${addedCount} insumo(s) al inventario`);
    }

    function applyOtherMatRowsToCalculator() {
        let totalExtra = 0;
        otherMatDraftRows.forEach(row => {
            const material = (appData.otherMaterials || []).find(m => Number(m.id) === Number(row.materialId));
            const qty = Math.max(0, Number(row.qty) || 0);
            const unitCost = Math.max(0, Number(row.unitCost) || 0);
            totalExtra += qty * unitCost;
            calcOtherCostRows.push({
                id: Date.now() + Math.floor(Math.random() * 10000),
                materialId: material ? material.id : null,
                source: material ? "inventory" : "custom",
                name: material ? material.name : "Insumo personalizado",
                unit: material ? (material.unit || "unidad") : (row.unit || "unidad"),
                qty,
                unitCost
            });
        });
        renderCalcOtherCostRows();
        calculateQuote();
        switchTab("calculadora");
        showToast(`🧮 Se agregaron los insumos por separado (${formatMoney(totalExtra)})`);
    }

    function adjustOtherMaterialStock(id, delta) {
        const mat = (appData.otherMaterials || []).find(m => Number(m.id) === Number(id));
        if (!mat) return;
        mat.stock = Math.max(0, (Number(mat.stock) || 0) + delta);
        saveData();
        populateExpenseOtherMatTargets();
    }

    function deleteOtherMaterial(id) {
        if (!requireOwner()) return;
        appData.otherMaterials = (appData.otherMaterials || []).filter(m => Number(m.id) !== Number(id));
        saveData();
        populateExpenseOtherMatTargets();
        populateCalcOtherMaterials();
        showToast("Insumo eliminado");
    }

    function populateCalcOtherMaterials() {
        const sel = document.getElementById("calcOtherMatHelper");
        if (!sel) return;
        sel.innerHTML = `<option value="">+ Sumar insumo del inventario (herraje, lápiz, hoja...)</option>`;
        (appData.otherMaterials || []).forEach(m => {
            const opt = document.createElement("option");
            opt.value = String(m.id);
            opt.textContent = `${m.name} (${formatMoney(m.unitCost)} / ${m.unit})`;
            sel.appendChild(opt);
        });
    }

    function applyOtherMaterialToCalc(idStr) {
        if (!idStr) return;
        addCalcOtherCostRow("inventory", Number(idStr));
        const helper = document.getElementById("calcOtherMatHelper");
        if (helper) helper.value = "";
    }


    // ==================== v15: RESUMEN, RESINA, INSUMOS POR CATEGORÍA, CLIENTES Y COTIZACIÓN PDF ====================
    // Nota: se usan "var" y funciones para que estén disponibles desde la carga inicial de datos.
    var currentPrintMode = "fdm";
    var currentCoatingType = "epoxy";
    var openSupplyCats = {};
    var openInvCats = {};
    var supplySearchTerm = "";
    var lastClientDir = [];
    var ORDER_FLOW = ["Cotizado", "En Impresión", "Post-procesado", "Listo", "Entregado"];

    function getDefaultSupplyCategories() {
        return ["Argollas y llaveros", "Imanes", "Herrajes y tornillos", "Cadenas y cordones", "Empaque y bolsas", "Papel, stickers y tintas", "Electrónica y NFC", "Otros"];
    }

    function inferSupplyCategory(name) {
        const n = String(name || "").toLowerCase();
        if (/argolla|llavero|mosquet|anilla|\baro\b/.test(n)) return "Argollas y llaveros";
        if (/im[aá]n/.test(n)) return "Imanes";
        if (/tornillo|tuerca|inserto|herraje|bisagra|clavo|perno/.test(n)) return "Herrajes y tornillos";
        if (/cadena|cord[oó]n|cinta|lanyard|cuerda/.test(n)) return "Cadenas y cordones";
        if (/caja|bolsa|empaque|etiqueta|tarjeta|sobre/.test(n)) return "Empaque y bolsas";
        if (/hoja|papel|sticker|tinta|l[aá]piz|vinilo|adhesivo/.test(n)) return "Papel, stickers y tintas";
        if (/nfc|chip|led|bater|cable/.test(n)) return "Electrónica y NFC";
        return "Otros";
    }

    function catIcon(cat) {
        const c = String(cat || "").toLowerCase();
        if (c.includes("argolla")) return "🔗";
        if (c.includes("imán") || c.includes("iman")) return "🧲";
        if (c.includes("herraje") || c.includes("tornillo")) return "🔩";
        if (c.includes("cadena") || c.includes("cordón")) return "⛓️";
        if (c.includes("empaque")) return "🎁";
        if (c.includes("papel") || c.includes("sticker")) return "🖨️";
        if (c.includes("electr") || c.includes("nfc")) return "📲";
        return "📦";
    }

    function normalizeAppData(source) {
        const base = JSON.parse(JSON.stringify(defaultData));
        const value = source && typeof source === "object" && !Array.isArray(source) ? source : {};
        const settings = Object.assign({}, base.settings, value.settings || {});
        if (settings.lowSpoolThreshold === undefined) settings.lowSpoolThreshold = 150;
        if (settings.quoteValidityDays === undefined) settings.quoteValidityDays = 15;
        [["dryerWatts", 50], ["minOrderPrice", 0], ["commissionPct", 0], ["depositPct", 50], ["volMinQty", 0], ["volPct", 0]].forEach(([k, v]) => { if (settings[k] === undefined) settings[k] = v; });
        if (settings.quoteTerms === undefined) settings.quoteTerms = "Para iniciar la producción se requiere un abono del 50%. El saldo se paga al momento de la entrega.\nLos colores pueden variar levemente según el lote de material.";
        ["businessPhone", "businessEmail", "businessAddress", "businessTaxId"].forEach(k => { if (settings[k] === undefined) settings[k] = ""; });
        if (!Array.isArray(settings.supplyCategories) || !settings.supplyCategories.length) settings.supplyCategories = getDefaultSupplyCategories();
        const otherMaterials = (Array.isArray(value.otherMaterials) ? value.otherMaterials : base.otherMaterials).map(m => Object.assign({}, m, {
            category: m.category || inferSupplyCategory(m.name),
            minStock: m.minStock !== undefined ? m.minStock : 5
        }));
        otherMaterials.forEach(m => { if (!settings.supplyCategories.includes(m.category)) settings.supplyCategories.push(m.category); });
        const printers = (Array.isArray(value.printers) && value.printers.length ? value.printers : base.printers).map(p => Object.assign({ type: "fdm" }, p));
        return {
            settings,
            printers,
            filaments: Array.isArray(value.filaments) ? value.filaments : base.filaments,
            otherMaterials,
            orders: Array.isArray(value.orders) ? value.orders : [],
            templates: Array.isArray(value.templates) ? value.templates : [],
            expenses: Array.isArray(value.expenses) ? value.expenses : [],
            clients: Array.isArray(value.clients) ? value.clients : []
        };
    }

    // ---------- Utilidades ----------
    function localDateISO(d) {
        d = d || new Date();
        const z = n => String(n).padStart(2, "0");
        return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate());
    }
    function addDaysISO(iso, days) {
        const parts = String(iso || localDateISO()).split("-").map(Number);
        const d = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
        d.setDate(d.getDate() + (Number(days) || 0));
        return localDateISO(d);
    }
    function esc(v) { return escapeCostItemText(v); }
    function normText(s) { return String(s || "").trim().toLocaleLowerCase("es-CO"); }
    function isResinPrintType(t) { return /^Resina Impresi/i.test(String(t || "")); }
    function isCoatingType(t) { t = String(t || ""); return t === "Resina Epóxica A+B" || t === "Resina UV"; }
    function materialUnit(f) { return f && isResinPrintType(f.type) ? "ml" : "g"; }
    function fdmFilaments() {
        const list = appData.filaments.filter(f => !isResinPrintType(f.type) && !isCoatingType(f.type));
        return list.length ? list : appData.filaments;
    }
    function resinPrintMaterials() { return appData.filaments.filter(f => isResinPrintType(f.type)); }
    function coatingMaterials() { return appData.filaments.filter(f => isCoatingType(f.type)); }
    function findFilament(id) { return appData.filaments.find(f => String(f.id) === String(id)); }
    function findSupply(id) { return (appData.otherMaterials || []).find(m => String(m.id) === String(id)); }
    function numVal(id, def) {
        const el = document.getElementById(id);
        if (!el || el.value === "") return def || 0;
        const v = Number(el.value);
        return isFinite(v) ? v : (def || 0);
    }
    function setVal(id, v) {
        const el = document.getElementById(id);
        if (el && v !== undefined && v !== null) el.value = v;
    }
    function setText(id, v) {
        const el = document.getElementById(id);
        if (el) el.textContent = v;
    }
    function isSupplyLow(m) { return (Number(m.stock) || 0) <= (Number(m.minStock) || 0); }
    function supplyCategoriesInUse(list) {
        const order = (appData.settings.supplyCategories || getDefaultSupplyCategories()).slice();
        (list || []).forEach(m => { if (m.category && !order.includes(m.category)) order.push(m.category); });
        return order;
    }

    // ---------- Navegación ----------
    function getPageMeta(tabId) {
        const meta = {
            resumen: ["Resumen del taller", "Ventas, pedidos en curso y alertas de inventario de un vistazo."],
            calculadora: ["Cotizador", "Calcula el precio de piezas en filamento o resina, con acabados e insumos."],
            pedidos: ["Pedidos", "Sigue cada pedido desde la cotización hasta la entrega."],
            clientes: ["Clientes", "Datos de contacto e historial de compras de cada cliente."],
            inventario: ["Inventario", "Filamentos, resinas e insumos organizados por categoría."],
            finanzas: ["Finanzas", "Ventas, costos, gastos y ganancia por periodo."],
            configuracion: ["Configuración", "Tarifas, impresoras, marca, cotizaciones y accesos."]
        };
        return meta[tabId] || meta.resumen;
    }

    function switchTab(tabId, btn) {
        if (currentRole === "employee" && (tabId === "finanzas" || tabId === "configuracion")) { showToast(currentLanguage === "en" ? "This section is restricted to the owner." : "Esta sección está reservada para el propietario."); return; }
        document.querySelectorAll(".tab-content").forEach(el => el.classList.remove("active"));
        document.querySelectorAll(".tab-btn").forEach(el => el.classList.remove("active"));
        const targetSection = document.getElementById("tab-" + tabId);
        if (targetSection) targetSection.classList.add("active");
        const matchBtn = btn || document.querySelector(`.tab-btn[data-tab="${tabId}"]`);
        if (matchBtn) matchBtn.classList.add("active");
        const meta = getPageMeta(tabId);
        setText("pageTitle", meta[0]);
        setText("pageSubtitle", meta[1]);
        updateAllViews();
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    // ---------- Resumen ----------
    function monthLabel(ym) {
        const names = currentLanguage === "en"
            ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
            : ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
        return names[Number(ym.slice(5, 7)) - 1] || ym;
    }

    function renderDashboard() {
        const wrap = document.getElementById("tab-resumen");
        if (!wrap) return;
        const orders = Array.isArray(appData.orders) ? appData.orders : [];
        const st = o => normText(o.status);
        const now = new Date();
        const ym = localDateISO(now).slice(0, 7);
        const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const prevYm = localDateISO(prev).slice(0, 7);
        const deliveredIn = month => orders.filter(o => st(o) === "entregado" && String(o.date || "").slice(0, 7) === month);
        const sum = (list, key) => list.reduce((s, o) => s + (Number(o[key]) || 0), 0);

        const cur = deliveredIn(ym);
        const last = deliveredIn(prevYm);
        const sales = sum(cur, "totalPrice"), lastSales = sum(last, "totalPrice");
        const profit = sum(cur, "profit");
        setText("dashMonthSales", formatMoney(sales));
        const salesSub = document.getElementById("dashMonthSalesSub");
        if (salesSub) {
            if (lastSales > 0) {
                const pct = Math.round(((sales - lastSales) / lastSales) * 100);
                salesSub.innerHTML = `<span class="${pct >= 0 ? "delta-up" : "delta-down"}">${pct >= 0 ? "▲" : "▼"} ${Math.abs(pct)}%</span> vs. mes anterior · ${cur.length} entregados`;
            } else {
                salesSub.textContent = currentLanguage === "en" ? `${cur.length} orders delivered this month` : `${cur.length} pedidos entregados este mes`;
            }
        }
        setText("dashMonthProfit", formatMoney(profit));
        setText("dashMonthProfitSub", sales > 0 ? (currentLanguage === "en" ? `${Math.round((profit / sales) * 100)}% margin on sales` : `Margen ${Math.round((profit / sales) * 100)}% sobre ventas`) : (currentLanguage === "en" ? "No delivered sales this month" : "Sin ventas entregadas este mes"));

        const active = orders.filter(o => st(o) !== "entregado" && st(o) !== "cancelado");
        setText("dashActiveCount", String(active.length));
        const printing = active.filter(o => st(o) === "en impresión").length;
        setText("dashActiveSub", currentLanguage === "en" ? `${printing} printing · ${active.filter(o => st(o) === "listo").length} ready for pickup` : `${printing} imprimiendo · ${active.filter(o => st(o) === "listo").length} listos para entregar`);
        setText("dashPending", formatMoney(sum(active.filter(o => st(o) !== "cotizado"), "totalPrice")));
        setText("dashPendingSub", `${formatMoney(sum(active.filter(o => st(o) === "cotizado"), "totalPrice"))} ` + (currentLanguage === "en" ? "in unconfirmed quotes" : "en cotizaciones sin confirmar"));

        // Flujo del taller
        const pipe = document.getElementById("dashPipeline");
        if (pipe) {
            pipe.innerHTML = ORDER_FLOW.slice(0, 4).map(status => {
                const list = active.filter(o => o.status === status);
                const items = list.slice(0, 5).map(o => `
                    <div class="pipe-item">
                        <div style="min-width:0;"><strong>${esc(o.client)}</strong><small>${esc(o.project)} · ${Number(o.quantity) || 1} und</small></div>
                        <button type="button" class="btn btn-outline btn-sm" title="Pasar al siguiente estado" onclick="advanceOrderStatus(${Number(o.id)})">→</button>
                    </div>`).join("");
                const more = list.length > 5 ? `<div class="pipe-empty">+${list.length - 5} más</div>` : "";
                return `<div class="pipe-col"><h4>${status === "Listo" ? "Listo para entregar" : status}<span>${list.length}</span></h4>${items || '<div class="pipe-empty">Nada aquí por ahora.</div>'}${more}</div>`;
            }).join("");
        }

        // Ventas y ganancia de los últimos 6 meses
        const bars = document.getElementById("dashBars");
        if (bars) {
            const months = [];
            for (let i = 5; i >= 0; i--) months.push(localDateISO(new Date(now.getFullYear(), now.getMonth() - i, 1)).slice(0, 7));
            const data = months.map(m => { const l = deliveredIn(m); return { m, s: sum(l, "totalPrice"), p: Math.max(0, sum(l, "profit")) }; });
            const max = Math.max(1, ...data.map(d => d.s));
            bars.innerHTML = data.map(d => `
                <div class="bar-col" title="${monthLabel(d.m)}: ventas ${formatMoney(d.s)} · ganancia ${formatMoney(d.p)}">
                    <div class="bar-pair"><div class="bar" style="height:${(d.s / max) * 100}%"></div><div class="bar profit" style="height:${(d.p / max) * 100}%"></div></div>
                    <small>${monthLabel(d.m)}</small>
                </div>`).join("");
        }

        // Alertas de inventario
        const alerts = document.getElementById("dashAlerts");
        if (alerts) {
            const threshold = Number(appData.settings.lowSpoolThreshold) || 150;
            const rows = [];
            appData.filaments.forEach(f => {
                const rem = Number(f.remainingWeight) || 0;
                if (rem <= threshold) rows.push(`<div class="alert-item"><span><span class="color-dot" style="background:${esc(f.colorHex || "#94a3b8")}"></span>${esc(f.brand)} (${esc(f.colorName)})</span><strong>${Math.round(rem)} ${materialUnit(f)}</strong></div>`);
            });
            (appData.otherMaterials || []).forEach(m => {
                if (isSupplyLow(m)) rows.push(`<div class="alert-item"><span>${catIcon(m.category)} ${esc(m.name)}</span><strong>${Number(m.stock) || 0} ${esc(m.unit || "und")}</strong></div>`);
            });
            alerts.innerHTML = rows.length ? rows.join("") : '<div class="alert-item ok"><span>✅ Todo el inventario está por encima del mínimo.</span></div>';
        }

        // Últimos pedidos
        const recent = document.getElementById("dashRecentOrders");
        if (recent) {
            const list = orders.slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) || (Number(b.id) - Number(a.id))).slice(0, 6);
            recent.innerHTML = list.length ? list.map(o => `
                <tr><td>${esc(o.date)}</td><td><strong>${esc(o.client)}</strong></td><td>${esc(o.project)}</td><td><span class="status-pill">${esc(o.status)}</span></td><td class="sensitive-finance">${formatMoney(o.totalPrice)}</td></tr>`).join("")
                : '<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:1.2rem;">Ningún pedido registrado todavía.</td></tr>';
        }

        // Mejores clientes
        const top = document.getElementById("dashTopClients");
        if (top) {
            const byClient = {};
            orders.filter(o => st(o) === "entregado").forEach(o => {
                const k = normText(o.client);
                if (!byClient[k]) byClient[k] = { name: o.client, total: 0, count: 0 };
                byClient[k].total += Number(o.totalPrice) || 0;
                byClient[k].count += 1;
            });
            const list = Object.values(byClient).sort((a, b) => b.total - a.total).slice(0, 5);
            top.innerHTML = list.length ? list.map(c => `<tr><td><strong>${esc(c.name)}</strong></td><td>${c.count}</td><td>${formatMoney(c.total)}</td></tr>`).join("")
                : '<tr><td colspan="3" style="text-align:center; color:var(--text-muted); padding:1.2rem;">Aún no hay ventas entregadas.</td></tr>';
        }
    }

    function advanceOrderStatus(orderId) {
        const ord = appData.orders.find(o => Number(o.id) === Number(orderId));
        if (!ord) return;
        const idx = ORDER_FLOW.indexOf(ord.status);
        const next = ORDER_FLOW[Math.min(ORDER_FLOW.length - 1, idx + 1)] || "En Impresión";
        ord.status = next;
        saveData();
        showToast(`Estado actualizado a: ${next}`);
    }

    // ---------- Calculadora: modos de impresión y acabado ----------
    function setPrintMode(mode, skipAutofill) {
        currentPrintMode = mode === "resin" ? "resin" : "fdm";
        const isResin = currentPrintMode === "resin";
        ["modeBtnFdm", "modePanelFdm"].forEach(id => { const el = document.getElementById(id); if (el) el.classList.toggle("active", !isResin); });
        ["modeBtnResin", "modePanelResin"].forEach(id => { const el = document.getElementById(id); if (el) el.classList.toggle("active", isResin); });
        setText("lblPrintHours", isResin ? "Tiempo por placa (horas)" : "Tiempo Impresión (Horas)");
        setText("lblPrintMinutes", isResin ? "Tiempo por placa (minutos)" : "Tiempo Impresión (Minutos)");
        document.querySelectorAll(".fdm-only-field").forEach(el => { el.style.display = isResin ? "none" : ""; });
        populatePrinterSelect();
        populateResinSelects();
        if (isResin && !skipAutofill) {
            const f = findFilament(document.getElementById("calcResinPrintMaterial").value);
            if (f) setVal("calcResinPrintCostL", f.cost);
        }
        calculateQuote();
    }

    function setCoatingType(type, skipCalc) {
        currentCoatingType = type === "uv" ? "uv" : "epoxy";
        const uv = currentCoatingType === "uv";
        const b1 = document.getElementById("coatBtnEpoxy"), b2 = document.getElementById("coatBtnUv");
        if (b1) b1.classList.toggle("active", !uv);
        if (b2) b2.classList.toggle("active", uv);
        document.querySelectorAll(".coat-uv-only").forEach(el => { el.style.display = uv ? "grid" : "none"; });
        setText("lblResinGrams", uv ? "Gramos de resina UV por unidad" : "Gramos de mezcla (A+B) por unidad");
        setText("lblResinCost", uv ? "Costo del frasco de resina UV " : "Costo del kit de resina A+B ");
        setText("lblResinKitGrams", uv ? "Contenido del frasco (g)" : "Contenido del kit A+B (g)");
        if (!skipCalc) calculateQuote();
    }

    function populateResinSelects() {
        const rs = document.getElementById("calcResinPrintMaterial");
        if (rs) {
            const prev = rs.value;
            const list = resinPrintMaterials();
            rs.innerHTML = list.length
                ? list.map(f => `<option value="${esc(f.id)}">${esc(f.brand)} (${esc(f.colorName)}) - ${Math.round(Number(f.remainingWeight) || 0)} ml disp.</option>`).join("")
                : '<option value="">Agrega una resina de impresión en Inventario</option>';
            if (prev && list.some(f => String(f.id) === prev)) rs.value = prev;
        }
        const cs = document.getElementById("calcCoatMaterial");
        if (cs) {
            const prev = cs.value;
            const list = coatingMaterials();
            cs.innerHTML = '<option value="">Precio manual (sin vincular al inventario)</option>' +
                list.map(f => `<option value="${esc(f.id)}">${esc(f.brand)} · ${f.type === "Resina UV" ? "UV" : "A+B"} (${Math.round(Number(f.remainingWeight) || 0)} g disp.)</option>`).join("");
            if (prev && [...cs.options].some(o => o.value === prev)) cs.value = prev;
        }
    }

    function onResinPrintMaterialChange() {
        const f = findFilament(document.getElementById("calcResinPrintMaterial").value);
        if (f) setVal("calcResinPrintCostL", f.cost);
        calculateQuote();
    }

    function onCoatMaterialChange() {
        const f = findFilament(document.getElementById("calcCoatMaterial").value);
        if (f) {
            setVal("calcResinCostKg", f.cost);
            setVal("calcResinKitGrams", 1000);
            setCoatingType(f.type === "Resina UV" ? "uv" : "epoxy", true);
        }
        calculateQuote();
    }

    function renderFilamentRows() {
        const container = document.getElementById("filamentRowsContainer");
        if (!container) return;
        container.innerHTML = "";
        const list = fdmFilaments();
        calcFilamentRows.forEach((row, idx) => {
            const div = document.createElement("div");
            div.className = "filament-row";
            const optionsHtml = list.map(f => `<option value="${esc(f.id)}" ${String(f.id) === String(row.filamentId) ? "selected" : ""}>${esc(f.brand)} (${esc(f.colorName)}) - ${Math.round(Number(f.remainingWeight) || 0)}g disp.</option>`).join("");
            div.innerHTML = `
                <div class="form-group">
                    <label>Color ${idx + 1} (Del Inventario)</label>
                    <select onchange="onFilamentRowSelect(${idx}, this.value)">${optionsHtml}</select>
                </div>
                <div class="form-group sensitive-finance">
                    <label>Costo/Kg </label>
                    <input type="number" value="${Number(row.costKg) || 0}" min="0" step="1000" oninput="onFilamentRowCost(${idx}, this.value)">
                </div>
                <div class="form-group">
                    <label>Gramos (x1 und)</label>
                    <input type="number" value="${Number(row.grams) || 0}" min="0" step="1" oninput="onFilamentRowGrams(${idx}, this.value)">
                </div>
                <div class="form-group">
                    ${calcFilamentRows.length > 1
                        ? `<button type="button" class="btn btn-danger btn-sm" style="height:40px;" title="Quitar este color" onclick="removeFilamentRow(${idx})">✖</button>`
                        : `<div style="height:40px; width:36px;"></div>`}
                </div>`;
            container.appendChild(div);
        });
    }

    function addFilamentRow() {
        const list = fdmFilaments();
        const nextFil = list[calcFilamentRows.length % Math.max(1, list.length)] || list[0] || { id: 1, cost: 75000 };
        calcFilamentRows.push({ filamentId: nextFil.id, costKg: nextFil.cost, grams: 5 });
        renderFilamentRows();
        calculateQuote();
    }

    function populatePrinterSelect() {
        const sel = document.getElementById("calcPrinterSelect");
        if (!sel) return;
        const prev = sel.value;
        const wanted = currentPrintMode === "resin" ? "resin" : "fdm";
        let list = appData.printers.filter(p => (p.type || "fdm") === wanted);
        if (!list.length) list = appData.printers;
        sel.innerHTML = list.map(p => `<option value="${esc(p.id)}">${esc(p.name)} (${Number(p.watts) || 0}W)</option>`).join("");
        if (prev && list.some(p => String(p.id) === prev)) sel.value = prev;
    }

    function calculateQuote() {
        const qty = Math.max(1, Number(document.getElementById("calcQuantity").value) || 1);
        const isResinPrint = currentPrintMode === "resin";
        const weightPurge = isResinPrint ? 0 : numVal("calcWeightPurge");
        const failRate = numVal("calcFailRate");
        const fdmPerPlate = Math.max(1, Math.round(numVal("calcFdmPerPlate", 1)) || 1);
        const setupMin = numVal("calcSetupMin");
        const dryHours = isResinPrint ? 0 : numVal("calcDryHours");
        const shipping = numVal("calcShipping");
        const commissionPct = Math.min(60, Math.max(0, numVal("calcCommission")));
        const rushPct = Math.max(0, numVal("calcRush"));

        const hours = numVal("calcPrintHours");
        const minutes = numVal("calcPrintMinutes");
        const hoursPerJob = hours + (minutes / 60); // FDM: por unidad · Resina: por placa

        const designHours = numVal("calcDesignHours");
        const postMinutes = numVal("calcPostMinutes");
        const extraCosts = updateCalcOtherCostsTotal();

        const profitMargin = numVal("calcProfitMargin");
        const discountPct = numVal("calcDiscount");
        const taxPct = numVal("calcTax");
        const kwh = Number(appData.settings.kwhCost) || 0;
        const laborRate = Number(appData.settings.laborRate) || 0;

        // NFC
        const hasNfc = document.getElementById("calcHasNfc").checked;
        const nfcCount = Math.max(1, numVal("calcNfcCount", 1));
        const nfcUnitCost = numVal("calcNfcUnitCost");
        const nfcClientExtra = numVal("calcNfcClientExtra");

        // Acabado del logo con resina (epóxica A+B o UV)
        const hasResin = document.getElementById("calcHasResin").checked;
        const coatingType = currentCoatingType;
        const resinGrams = numVal("calcResinGrams");
        const resinKitCost = numVal("calcResinCostKg");
        const resinKitGrams = Math.max(1, numVal("calcResinKitGrams", 1000));
        const resinCostKg = (resinKitCost / resinKitGrams) * 1000;
        const resinMinutes = numVal("calcResinMinutes");
        const resinSupplies = numVal("calcResinSupplies");
        const resinClientExtra = numVal("calcResinClientExtra");
        const uvLampMin = numVal("calcUvLampMin");
        const uvPerBatch = Math.max(1, numVal("calcUvPerBatch", 1));
        const uvLampWatts = numVal("calcUvLampWatts");
        const stickerPaperType = (document.getElementById("calcStickerPaperType") || {}).value || "sticker";
        const stickerSheetCost = numVal("calcStickerSheetCost");
        const stickerPerSheet = Math.max(1, numVal("calcStickerPerSheet", 1));
        const coatMaterialId = (document.getElementById("calcCoatMaterial") || {}).value || "";

        // Impresión en resina
        const rpSel = document.getElementById("calcResinPrintMaterial");
        const resinPrint = {
            materialId: rpSel && rpSel.value ? Number(rpSel.value) : null,
            costL: numVal("calcResinPrintCostL"),
            ml: numVal("calcResinPrintMl"),
            perPlate: Math.max(1, numVal("calcResinPerPlate", 1)),
            ipaMl: numVal("calcResinIpaMl"),
            ipaCostL: numVal("calcResinIpaCostL"),
            plateSupplies: numVal("calcResinPlateSupplies"),
            cureMin: numVal("calcResinCureMin"),
            cureWatts: numVal("calcResinCureWatts")
        };

        const prtId = Number(document.getElementById("calcPrinterSelect").value);
        const printer = appData.printers.find(p => Number(p.id) === prtId) || { watts: 180, cost: 2000000, lifespanHours: 4000 };

        const rows = isResinPrint
            ? [{ filamentId: resinPrint.materialId, costKg: resinPrint.costL, grams: resinPrint.ml }]
            : calcFilamentRows;
        const unit = isResinPrint ? "ml" : "g";

        let totalGrams = 0, materialCost = 0;
        const filamentsUsed = [], colorSummaryParts = [], requiredById = {}, stockShortages = [];

        rows.forEach((row, index) => {
            const extraPurge = index === 0 ? weightPurge : 0;
            const rowTotal = ((Number(row.grams) || 0) + extraPurge) * qty;
            const filObj = findFilament(row.filamentId);
            const label = filObj ? `${filObj.brand} (${filObj.colorName})` : (isResinPrint ? "Resina de impresión" : "Filamento");
            totalGrams += rowTotal;
            materialCost += (rowTotal / 1000) * (Number(row.costKg) || 0);
            if (row.filamentId !== null && row.filamentId !== undefined) requiredById[row.filamentId] = (requiredById[row.filamentId] || 0) + rowTotal;
            filamentsUsed.push({
                filamentId: row.filamentId !== null && row.filamentId !== undefined ? Number(row.filamentId) : 0,
                filamentName: label,
                colorHex: filObj ? filObj.colorHex : "#94a3b8",
                gramsPerUnit: Number(row.grams) || 0,
                gramsTotal: Math.round(rowTotal),
                costKg: Number(row.costKg) || 0,
                unit
            });
            colorSummaryParts.push(`${filObj ? filObj.colorName : "Color"}: ${Math.round(rowTotal)}${unit}`);
        });

        Object.keys(requiredById).forEach(id => {
            const f = findFilament(id);
            if (!f) return;
            const needed = Math.round(requiredById[id]);
            const available = Math.round(Number(f.remainingWeight) || 0);
            if (needed > available) stockShortages.push(`<strong>${esc(f.brand)} (${esc(f.colorName)})</strong>: necesitas <strong>${needed}${unit}</strong> pero solo tienes <strong>${available}${unit}</strong> (faltan ${needed - available}${unit}).`);
        });
        calcOtherCostRows.forEach(r => {
            if (r.materialId === null || r.materialId === undefined) return;
            const m = findSupply(r.materialId);
            if (!m) return;
            const need = (Number(r.qty) || 0) * qty;
            if (need > (Number(m.stock) || 0)) stockShortages.push(`<strong>${esc(m.name)}</strong>: necesitas <strong>${need} ${esc(m.unit || "und")}</strong> pero tienes <strong>${Number(m.stock) || 0}</strong>.`);
        });
        if (hasResin && coatMaterialId) {
            const f = findFilament(coatMaterialId);
            const need = Math.round(resinGrams * qty);
            if (f && need > (Number(f.remainingWeight) || 0)) stockShortages.push(`<strong>${esc(f.brand)}</strong> (resina para logo): necesitas <strong>${need}g</strong> pero tienes <strong>${Math.round(Number(f.remainingWeight) || 0)}g</strong>.`);
        }

        const banner = document.getElementById("quoteStockAlertBanner");
        const bannerText = document.getElementById("quoteStockAlertText");
        if (banner && bannerText) {
            banner.classList.toggle("active", stockShortages.length > 0);
            bannerText.innerHTML = stockShortages.length ? `<strong>🚨 ¡No te alcanza el material para esta cotización!</strong><br>` + stockShortages.join("<br>") : "";
        }

        const colorsRowEl = document.getElementById("resColorsBreakdownRow");
        if (colorsRowEl) {
            colorsRowEl.style.display = rows.length > 1 ? "flex" : "none";
            if (rows.length > 1) setText("resColorsBreakdownText", "↳ Desglose: " + colorSummaryParts.join(" | "));
        }

        // Tiempo de máquina
        let plates = 0, totalPrintHours;
        if (isResinPrint) {
            plates = Math.ceil(qty / resinPrint.perPlate);
            totalPrintHours = hoursPerJob * plates;
        } else {
            plates = Math.ceil(qty / fdmPerPlate);
            totalPrintHours = hoursPerJob * plates;
        }
        const platesHint = document.getElementById("calcPlatesHint");
        if (platesHint) platesHint.textContent = isResinPrint
            ? `${plates} placa(s) para ${qty} unidad(es). El tiempo de impresión es por placa.`
            : (fdmPerPlate > 1 ? `${plates} impresión(es) de ${fdmPerPlate} piezas para ${qty} unidad(es). El tiempo de impresión es por cama completa.` : "El tiempo de impresión es por unidad. Si imprimes varias piezas juntas, usa “Piezas por cama”.");

        let resinPrintExtra = 0;
        if (isResinPrint) {
            const ipa = plates * (resinPrint.ipaMl / 1000) * resinPrint.ipaCostL;
            const supplies = plates * resinPrint.plateSupplies;
            const cureEnergy = (resinPrint.cureWatts / 1000) * ((resinPrint.cureMin * plates) / 60) * kwh;
            resinPrintExtra = ipa + supplies + cureEnergy;
        }
        const resinRow = document.getElementById("resResinPrintRow");
        if (resinRow) {
            resinRow.style.display = isResinPrint ? "flex" : "none";
            if (isResinPrint) setText("resResinPrintText", `↳ ${plates} placa(s) · alcohol, consumibles y curado: ${formatMoney(resinPrintExtra)}`);
        }

        const materialAll = materialCost + resinPrintExtra;
        const dryCost = ((Number(appData.settings.dryerWatts) || 0) / 1000) * dryHours * kwh;
        const energyCost = ((Number(printer.watts) || 0) / 1000) * totalPrintHours * kwh + dryCost;
        const maintCost = (Number(printer.maintPerHour) || 0) * totalPrintHours;
        const machineCost = ((Number(printer.cost) || 0) / (Number(printer.lifespanHours) || 4000)) * totalPrintHours + maintCost;
        const failCost = (materialAll + energyCost + machineCost) * (failRate / 100);
        const designCost = designHours * (Number(appData.settings.designRate) || 0);
        const postCost = ((postMinutes * qty) / 60) * laborRate;
        const setupCost = ((setupMin * Math.max(1, plates)) / 60) * laborRate;
        const laborCost = designCost + postCost + setupCost;
        const totalExtra = extraCosts * qty;

        let nfcBaseCostTotal = 0, nfcClientBonusTotal = 0;
        if (hasNfc) {
            nfcBaseCostTotal = nfcCount * nfcUnitCost * qty;
            nfcClientBonusTotal = nfcCount * nfcClientExtra * qty;
            setText("resNfcSummary", `${nfcCount * qty} chip(s) en total`);
        } else {
            setText("resNfcSummary", "No aplica");
        }

        let resinBaseCostTotal = 0, resinClientBonusTotal = 0;
        if (hasResin) {
            const liquid = ((resinGrams * qty) / 1000) * resinCostKg;
            const labor = ((resinMinutes * qty) / 60) * laborRate;
            const consumables = resinSupplies * qty;
            const sheets = stickerPaperType === "none" ? 0 : Math.ceil(qty / stickerPerSheet);
            const paper = sheets * stickerSheetCost;
            const lamp = coatingType === "uv" ? (uvLampWatts / 1000) * ((Math.ceil(qty / uvPerBatch) * uvLampMin) / 60) * kwh : 0;
            resinBaseCostTotal = liquid + labor + consumables + paper + lamp;
            resinClientBonusTotal = resinClientExtra * qty;
            setText("resResinSummary", `${Math.round(resinGrams * qty)}g ${coatingType === "uv" ? "UV" : "A+B"}${sheets ? ` + ${sheets} hoja(s)` : ""} + mano de obra`);
        } else {
            setText("resResinSummary", "No aplica");
        }

        const print3DBaseCost = materialAll + energyCost + machineCost + failCost + laborCost + totalExtra;
        const baseCost = print3DBaseCost + nfcBaseCostTotal + resinBaseCostTotal + shipping;
        const rawProfit3D = print3DBaseCost * (profitMargin / 100);
        const addonsTotalCharge = nfcBaseCostTotal + nfcClientBonusTotal + resinBaseCostTotal + resinClientBonusTotal;
        const priceNotes = [];
        let subtotal = print3DBaseCost + rawProfit3D + addonsTotalCharge;
        if (rushPct > 0) { subtotal += subtotal * (rushPct / 100); priceNotes.push(`⚡ Recargo por urgencia +${rushPct}%`); }
        subtotal -= subtotal * (discountPct / 100);
        const volMin = Number(appData.settings.volMinQty) || 0, volPct = Number(appData.settings.volPct) || 0;
        const volApplied = volMin > 0 && volPct > 0 && qty >= volMin ? volPct : 0;
        if (volApplied) { subtotal -= subtotal * (volApplied / 100); priceNotes.push(`🏷️ Descuento por cantidad −${volApplied}% (desde ${volMin} und)`); }
        subtotal += shipping;
        let taxAmount = subtotal * (taxPct / 100);
        let grossPrice = (subtotal + taxAmount) / (1 - commissionPct / 100);
        const minOrder = Number(appData.settings.minOrderPrice) || 0;
        let minApplied = false;
        if (minOrder > 0 && grossPrice < minOrder) {
            taxAmount = taxAmount * (minOrder / grossPrice || 0);
            grossPrice = minOrder; minApplied = true;
            priceNotes.push(`🔒 Se aplicó tu precio mínimo por pedido (${formatMoney(minOrder)})`);
        }
        const finalPrice = roundPrice(grossPrice);
        const commissionAmount = finalPrice * (commissionPct / 100);
        const netProfit = finalPrice - taxAmount - commissionAmount - baseCost;
        const breakEven = roundPrice((baseCost * (1 + taxPct / 100)) / (1 - commissionPct / 100));
        const netOfTaxes = finalPrice - taxAmount - commissionAmount;
        const realMargin = finalPrice > 0 ? (netProfit / Math.max(1e-9, finalPrice - taxAmount)) * 100 : 0;
        const depositPct = Number(appData.settings.depositPct) || 0;
        const deposit = roundMoney(finalPrice * depositPct / 100);

        setText("resMaterialLabel", isResinPrint ? "💧 Resina de impresión y lavado (" : "🧵 Costo de Filamentos (");
        setText("resTotalGrams", String(Math.round(totalGrams)));
        setText("resTotalUnit", unit);
        setText("resTotalHours", totalPrintHours.toFixed(1));
        setText("resMaterialCost", formatMoney(materialAll));
        setText("resEnergyCost", formatMoney(energyCost));
        setText("resMachineCost", formatMoney(machineCost));
        setText("resFailCost", formatMoney(failCost));
        setText("resLaborCost", formatMoney(laborCost));
        setText("resNfcBaseCost", formatMoney(nfcBaseCostTotal));
        setText("resResinBaseCost", formatMoney(resinBaseCostTotal));
        setText("resExtraCost", formatMoney(totalExtra));
        setText("resBaseCost", formatMoney(baseCost));
        setText("resAddonsBonus", formatMoney(nfcClientBonusTotal + resinClientBonusTotal));
        setText("resNetProfit", formatMoney(netProfit));
        setText("resTaxAmount", formatMoney(taxAmount));
        const showRow = (id, on) => { const el = document.getElementById(id); if (el) el.style.display = on ? "flex" : "none"; };
        showRow("resShippingRow", shipping > 0); setText("resShippingCost", formatMoney(shipping));
        showRow("resCommissionRow", commissionPct > 0); setText("resCommissionPct", String(commissionPct)); setText("resCommissionCost", formatMoney(commissionAmount));
        showRow("resPriceNotesRow", priceNotes.length > 0); setText("resPriceNotes", priceNotes.join(" · "));
        setText("resRealMargin", `${realMargin.toFixed(0)}%`);
        const rm = document.getElementById("resRealMargin"); if (rm) rm.style.color = realMargin < 15 ? "var(--danger)" : (realMargin < 30 ? "var(--warning)" : "var(--accent)");
        setText("resBreakEven", formatMoney(breakEven));
        setText("resDepositPct", String(depositPct)); setText("resDeposit", formatMoney(deposit));
        showRow("resDepositBox", depositPct > 0);
        const rulesHint = document.getElementById("calcSaleRulesHint");
        if (rulesHint) rulesHint.textContent = [
            minOrder > 0 ? `Precio mínimo por pedido: ${formatMoney(minOrder)}` : "",
            volMin > 0 && volPct > 0 ? `Descuento automático: −${volPct}% desde ${volMin} unidades` : "",
            "Estas reglas se cambian en Configuración."
        ].filter(Boolean).join(" · ");
        setText("resTotalPrice", formatMoney(finalPrice));
        setText("resProfitBadge", `Ganancia Neta: ${formatMoney(netProfit)}`);
        setText("resUnitPrice", `Precio unitario (${qty} und): ${formatMoney(finalPrice / qty)}`);

        const primary = filamentsUsed[0] || { filamentId: 0, filamentName: "PLA Estándar" };
        const materialName = isResinPrint
            ? `Resina ${primary.filamentName}`
            : (filamentsUsed.length > 1 ? `Multicolor (${filamentsUsed.length} colores)` : primary.filamentName);

        currentQuote = {
            project: document.getElementById("calcProjectName").value.trim() || "Pieza Impresa 3D",
            client: document.getElementById("calcClientName").value.trim() || "Cliente General",
            quantity: qty,
            printMode: currentPrintMode,
            plates,
            commission: roundMoney(commissionAmount),
            shipping: roundMoney(shipping),
            deposit,
            filamentId: primary.filamentId,
            filamentName: materialName,
            filamentsUsed,
            gramsTotal: Math.round(totalGrams),
            hoursTotal: Number(totalPrintHours.toFixed(1)),
            baseCost: roundMoney(baseCost),
            totalPrice: roundMoney(finalPrice),
            profit: roundMoney(netProfit),
            costBreakdown: {
                material: roundMoney(materialAll), energy: roundMoney(energyCost), machine: roundMoney(machineCost),
                fail: roundMoney(failCost), labor: roundMoney(laborCost), nfc: roundMoney(nfcBaseCostTotal),
                resin: roundMoney(resinBaseCostTotal), extra: roundMoney(totalExtra),
                maintenance: roundMoney(maintCost), setup: roundMoney(setupCost), drying: roundMoney(dryCost), shipping: roundMoney(shipping), commission: roundMoney(commissionAmount)
            },
            calcParams: {
                printMode: currentPrintMode,
                filamentRows: JSON.parse(JSON.stringify(calcFilamentRows)),
                resinPrint,
                weightPurge: isResinPrint ? numVal("calcWeightPurge") : weightPurge,
                failRate, printerId: prtId, printHours: hours, printMinutes: minutes,
                designHours, postMinutes, extraCosts,
                extraManualCost: numVal("calcExtraManual"),
                extraCostItems: JSON.parse(JSON.stringify(calcOtherCostRows)),
                profitMargin, discount: discountPct, tax: taxPct,
                fdmPerPlate, setupMin, dryHours: numVal("calcDryHours"), shipping, commissionPct, rushPct, volDiscount: volApplied, minApplied,
                hasNfc, nfcCount, nfcUnitCost, nfcClientExtra,
                hasResin, coatingType, coatMaterialId,
                resinGrams, resinKitCost, resinKitGrams, resinCostKg: Math.round(resinCostKg),
                resinMinutes, resinSupplies, resinClientExtra,
                uvLampMin, uvPerBatch, uvLampWatts,
                stickerPaperType, stickerSheetCost, stickerPerSheet
            }
        };
    }

    function resetCalculator() {
        cancelEditOrderInCalculator(false);
        setVal("calcProjectName", "");
        setVal("calcClientName", "");
        setVal("calcQuantity", 1);
        const firstFil = fdmFilaments()[0] || { id: 1, cost: 65000 };
        calcFilamentRows = [{ filamentId: firstFil.id, costKg: firstFil.cost, grams: 10 }];
        renderFilamentRows();
        setVal("calcWeightPurge", 0);
        setVal("calcPrintHours", 0);
        setVal("calcPrintMinutes", 25);
        setVal("calcDesignHours", 0);
        setVal("calcPostMinutes", 10);
        setVal("calcExtraManual", 0);
        setVal("calcFdmPerPlate", 1);
        setVal("calcSetupMin", 5);
        setVal("calcDryHours", 0);
        setVal("calcShipping", 0);
        setVal("calcCommission", Number(appData.settings.commissionPct) || 0);
        setVal("calcRush", 0);
        calcOtherCostRows = [];
        renderCalcOtherCostRows();
        updateCalcOtherCostsTotal();
        document.getElementById("calcHasNfc").checked = false;
        document.getElementById("calcHasResin").checked = false;
        toggleAddonBoxes();
        showToast("Calculadora reiniciada");
    }

    function editOrderInCalculator(orderId) {
        const ord = appData.orders.find(o => Number(o.id) === Number(orderId));
        if (!ord) return;
        editingOrderId = ord.id;
        document.getElementById("editOrderBanner").classList.add("active");
        setText("editingOrderLabel", `${ord.project} (${ord.client})`);
        const btnSave = document.getElementById("btnSaveQuoteOrder");
        btnSave.textContent = "💾 Actualizar Pedido Existente";
        btnSave.className = "btn btn-warning";

        fillCalculatorFromOrder(ord);
        switchTab("calculadora");
        showToast("✏️ Pedido cargado en la calculadora para editar");
    }

    function fillCalculatorFromOrder(ord) {
        setVal("calcProjectName", ord.project || "");
        setVal("calcClientName", ord.client || "");
        setVal("calcQuantity", ord.quantity || 1);
        const p = ord.calcParams || {};

        if (p.filamentRows && p.filamentRows.length > 0) {
            calcFilamentRows = JSON.parse(JSON.stringify(p.filamentRows));
        } else {
            const fil = findFilament(ord.filamentId) || fdmFilaments()[0];
            calcFilamentRows = [{
                filamentId: fil ? fil.id : 1,
                costKg: p.filamentCostKg !== undefined ? p.filamentCostKg : (fil ? fil.cost : 65000),
                grams: p.weightModel !== undefined ? p.weightModel : Math.round((ord.gramsTotal || 10) / (ord.quantity || 1))
            }];
        }
        renderFilamentRows();

        setPrintMode(p.printMode === "resin" ? "resin" : "fdm", true);
        const rp = p.resinPrint || {};
        if (rp.materialId) setVal("calcResinPrintMaterial", rp.materialId);
        setVal("calcResinPrintCostL", rp.costL !== undefined ? rp.costL : 120000);
        setVal("calcResinPrintMl", rp.ml !== undefined ? rp.ml : 15);
        setVal("calcResinPerPlate", rp.perPlate !== undefined ? rp.perPlate : 4);
        setVal("calcResinIpaMl", rp.ipaMl !== undefined ? rp.ipaMl : 100);
        setVal("calcResinIpaCostL", rp.ipaCostL !== undefined ? rp.ipaCostL : 25000);
        setVal("calcResinPlateSupplies", rp.plateSupplies !== undefined ? rp.plateSupplies : 2500);
        setVal("calcResinCureMin", rp.cureMin !== undefined ? rp.cureMin : 6);
        setVal("calcResinCureWatts", rp.cureWatts !== undefined ? rp.cureWatts : 60);

        setVal("calcWeightPurge", p.weightPurge !== undefined ? p.weightPurge : 0);
        setVal("calcFailRate", p.failRate !== undefined ? p.failRate : 8);
        if (p.printerId) setVal("calcPrinterSelect", p.printerId);

        const divisor = p.printMode === "resin" ? Math.max(1, Number(ord.plates) || 1) : (ord.quantity || 1);
        const unitHours = (ord.hoursTotal || 0) / divisor;
        const defaultH = Math.floor(unitHours);
        const defaultM = Math.round((unitHours - defaultH) * 60);
        setVal("calcPrintHours", p.printHours !== undefined ? p.printHours : defaultH);
        setVal("calcPrintMinutes", p.printMinutes !== undefined ? p.printMinutes : defaultM);
        setVal("calcDesignHours", p.designHours !== undefined ? p.designHours : 0);
        setVal("calcPostMinutes", p.postMinutes !== undefined ? p.postMinutes : 10);
        setVal("calcExtraManual", p.extraManualCost !== undefined
            ? p.extraManualCost
            : (p.extraCostItems && p.extraCostItems.length ? 0 : (p.extraCosts !== undefined ? p.extraCosts : 0)));
        restoreCalcOtherCostRows(p.extraCostItems || []);
        updateCalcOtherCostsTotal();
        setVal("calcProfitMargin", p.profitMargin !== undefined ? p.profitMargin : 120);
        setVal("calcDiscount", p.discount !== undefined ? p.discount : 0);
        setVal("calcTax", p.tax !== undefined ? p.tax : 0);

        document.getElementById("calcHasNfc").checked = Boolean(p.hasNfc);
        setVal("calcNfcCount", p.nfcCount !== undefined ? p.nfcCount : 1);
        setVal("calcNfcUnitCost", p.nfcUnitCost !== undefined ? p.nfcUnitCost : 2000);
        setVal("calcNfcClientExtra", p.nfcClientExtra !== undefined ? p.nfcClientExtra : 10000);

        document.getElementById("calcHasResin").checked = Boolean(p.hasResin);
        setCoatingType(p.coatingType === "uv" ? "uv" : "epoxy", true);
        populateResinSelects();
        setVal("calcCoatMaterial", p.coatMaterialId || "");
        setVal("calcResinGrams", p.resinGrams !== undefined ? p.resinGrams : 7);
        setVal("calcResinCostKg", p.resinKitCost !== undefined ? p.resinKitCost : (p.resinCostKg !== undefined ? p.resinCostKg : 70000));
        setVal("calcResinKitGrams", p.resinKitGrams !== undefined ? p.resinKitGrams : 1000);
        setVal("calcResinMinutes", p.resinMinutes !== undefined ? p.resinMinutes : 10);
        setVal("calcResinSupplies", p.resinSupplies !== undefined ? p.resinSupplies : 500);
        setVal("calcResinClientExtra", p.resinClientExtra !== undefined ? p.resinClientExtra : 4500);
        setVal("calcUvLampMin", p.uvLampMin !== undefined ? p.uvLampMin : 3);
        setVal("calcUvPerBatch", p.uvPerBatch !== undefined ? p.uvPerBatch : 6);
        setVal("calcUvLampWatts", p.uvLampWatts !== undefined ? p.uvLampWatts : 36);
        // Los pedidos anteriores a v15 no incluían papel: se respetan sin agregarlo.
        setVal("calcStickerPaperType", p.stickerPaperType || "none");
        setVal("calcStickerSheetCost", p.stickerSheetCost !== undefined ? p.stickerSheetCost : 1500);
        setVal("calcStickerPerSheet", p.stickerPerSheet !== undefined ? p.stickerPerSheet : 12);

        setVal("calcFdmPerPlate", p.fdmPerPlate !== undefined ? p.fdmPerPlate : 1);
        setVal("calcSetupMin", p.setupMin !== undefined ? p.setupMin : 0);
        setVal("calcDryHours", p.dryHours !== undefined ? p.dryHours : 0);
        setVal("calcShipping", p.shipping !== undefined ? p.shipping : 0);
        setVal("calcCommission", p.commissionPct !== undefined ? p.commissionPct : 0);
        setVal("calcRush", p.rushPct !== undefined ? p.rushPct : 0);
        toggleAddonBoxes();
        calculateQuote();
    }

    // ---------- Catálogo de insumos en la cotización ----------
    function renderSupplyCatalog() {
        const wrap = document.getElementById("calcSupplyCatalog");
        if (!wrap) return;
        const list = appData.otherMaterials || [];
        const term = normText(supplySearchTerm);
        if (!list.length) {
            wrap.innerHTML = '<div class="stat-sub">Todavía no tienes insumos en el inventario. Agrégalos en Inventario → Nuevo insumo.</div>';
            return;
        }
        const html = supplyCategoriesInUse(list).map(cat => {
            let items = list.filter(m => m.category === cat);
            if (term) items = items.filter(m => normText(`${m.name} ${m.colorName || ""} ${cat}`).includes(term));
            if (!items.length) return "";
            const inQuote = items.filter(m => calcOtherCostRows.some(r => String(r.materialId) === String(m.id))).length;
            const open = term ? true : Boolean(openSupplyCats[cat]);
            const itemsHtml = items.map(m => {
                const row = calcOtherCostRows.find(r => String(r.materialId) === String(m.id));
                return `
                    <div class="supply-item ${row ? "in-quote" : ""}">
                        <div class="si-name"><span class="color-dot" style="background:${esc(m.colorHex || "#94a3b8")}"></span><strong>${esc(m.name)}</strong>
                            <small>${m.colorName ? esc(m.colorName) + " · " : ""}<span class="sensitive-finance">${formatMoney(m.unitCost || 0)} / ${esc(m.unit || "unidad")}</span></small></div>
                        <span class="stock-chip ${isSupplyLow(m) ? "low" : ""}">${Number(m.stock) || 0} ${esc(m.unit || "und")}</span>
                        <input type="number" min="0" step="1" value="${row ? Number(row.qty) || 0 : 1}" id="supQty_${esc(m.id)}" title="Cantidad por cada pieza" aria-label="Cantidad por pieza">
                        <button type="button" class="btn ${row ? "btn-accent" : "btn-primary"} btn-sm" onclick="addSupplyFromCatalog('${esc(m.id)}')">${row ? "✓ Actualizar" : "＋ Agregar"}</button>
                    </div>`;
            }).join("");
            return `<details class="supply-cat" ${open ? "open" : ""} data-cat="${esc(cat)}" ontoggle="rememberSupplyCat(this)">
                <summary><span class="cat-name">${catIcon(cat)} ${esc(cat)}</span><span class="cat-count">${items.length} artículo(s)${inQuote ? ` · ${inQuote} en esta cotización` : ""}</span></summary>
                <div class="supply-items">${itemsHtml}</div>
            </details>`;
        }).join("");
        wrap.innerHTML = html || `<div class="stat-sub">Sin resultados para “${esc(supplySearchTerm)}”.</div>`;
    }

    function rememberSupplyCat(el) {
        if (normText(supplySearchTerm)) return;
        openSupplyCats[el.dataset.cat] = el.open;
    }

    function onSupplySearch(value) {
        supplySearchTerm = value || "";
        renderSupplyCatalog();
    }

    function addSupplyFromCatalog(id) {
        const m = findSupply(id);
        if (!m) return;
        const input = document.getElementById("supQty_" + id);
        const q = Math.max(0, Number(input ? input.value : 1) || 0);
        const idx = calcOtherCostRows.findIndex(r => String(r.materialId) === String(id));
        if (idx >= 0) {
            if (q === 0) calcOtherCostRows.splice(idx, 1);
            else calcOtherCostRows[idx].qty = q;
        } else {
            if (q === 0) return;
            calcOtherCostRows.push({
                id: Date.now() + Math.floor(Math.random() * 1000), materialId: m.id, source: "inventory",
                name: m.name, unit: m.unit || "unidad", qty: q, unitCost: Number(m.unitCost) || 0
            });
        }
        renderCalcOtherCostRows();
        calculateQuote();
        showToast(q === 0 ? `Se quitó ${m.name} de la cotización` : `📦 ${m.name}: ${q} por pieza`);
    }

    // ---------- Inventario ----------
    function onInvTypeChange() {
        const t = document.getElementById("invType").value;
        if (isResinPrintType(t)) {
            setText("lblInvInitial", "Contenido del frasco (ml)");
            setText("lblInvRemaining", "Contenido restante (ml)");
            setText("lblInvCost", "Precio pagado por el frasco ");
            setVal("invInitialWeight", 1000); setVal("invRemainingWeight", 1000);
        } else if (isCoatingType(t)) {
            setText("lblInvInitial", "Contenido del kit / frasco (g)");
            setText("lblInvRemaining", "Contenido restante (g)");
            setText("lblInvCost", "Precio pagado por el kit / frasco ");
        } else {
            setText("lblInvInitial", "Peso Inicial Bobina/Kit (g)");
            setText("lblInvRemaining", "Peso Actual Restante (g)");
            setText("lblInvCost", "Precio pagado por la bobina ");
        }
    }

    function addFilament() {
        const brand = document.getElementById("invBrand").value.trim() || "Bobina Genérica";
        const type = document.getElementById("invType").value;
        const colorName = document.getElementById("invColorName").value.trim() || "Estándar";
        const colorHex = document.getElementById("invColorHex").value;
        const initialWeight = Math.max(1, numVal("invInitialWeight", 1000));
        const remainingWeight = Math.max(0, numVal("invRemainingWeight", initialWeight));
        const price = numVal("invCost", 65000);
        // Se guarda el costo por kg (o por litro en resinas) para que la calculadora sea exacta.
        const cost = Math.round((price / initialWeight) * 1000);
        appData.filaments.push({ id: Date.now(), brand, type, colorName, colorHex, initialWeight, remainingWeight, cost });
        saveData();
        renderFilamentRows();
        showToast("🧵 Material agregado al inventario");
    }

    function renderInventory() {
        const tbody = document.getElementById("inventoryTableBody");
        if (!tbody) return;
        const threshold = Number(appData.settings.lowSpoolThreshold) || 150;
        const lowSpools = [];
        const groups = [
            { title: "🧵 Filamentos (FDM)", test: f => !isResinPrintType(f.type) && !isCoatingType(f.type) },
            { title: "💧 Resinas de impresión (SLA / MSLA)", test: f => isResinPrintType(f.type) },
            { title: "✨ Resinas para acabado de logos", test: f => isCoatingType(f.type) }
        ];
        let html = "";
        groups.forEach(g => {
            const list = appData.filaments.filter(g.test);
            if (!list.length) return;
            html += `<tr class="group-row"><td colspan="5">${g.title} · ${list.length}</td></tr>`;
            list.forEach(f => {
                const unit = materialUnit(f);
                const rem = Math.round(Number(f.remainingWeight) || 0);
                const initW = Number(f.initialWeight) || 1000;
                const pct = Math.min(100, Math.round((rem / initW) * 100));
                const isLow = rem <= threshold || pct <= 15;
                if (isLow) lowSpools.push(`${esc(f.brand)} (${esc(f.colorName)}): <strong>${rem}${unit}</strong>`);
                const barColor = isLow ? "var(--danger)" : pct < 45 ? "var(--warning)" : "var(--accent)";
                html += `
                <tr>
                    <td><span class="color-dot" style="background-color:${esc(f.colorHex)}"></span><strong>${esc(f.brand)}</strong> <span style="color:var(--text-muted)">(${esc(f.colorName)})</span>
                        ${isLow ? `<br><span class="tag-pill" style="background:rgba(239,68,68,0.2); color:#fca5a5; border:1px solid rgba(239,68,68,0.45);">⚠️ Por acabarse (comprar)</span>` : ""}</td>
                    <td>${esc(f.type)}</td>
                    <td>${formatMoney(f.cost)} / ${unit === "ml" ? "L" : "kg"}</td>
                    <td style="min-width:150px;"><div>${rem}${unit} / ${initW}${unit} (${pct}%)</div><div class="progress-bar"><div class="progress-fill" style="width:${pct}%; background-color:${barColor}"></div></div></td>
                    <td><div style="display:flex; gap:0.3rem;">
                        <button type="button" class="btn btn-outline btn-sm" title="Corregir cantidad restante" onclick="editFilamentStock('${esc(f.id)}')">✏️</button>
                        <button type="button" class="btn btn-danger btn-sm" onclick="deleteFilament(${Number(f.id)})">🗑️</button></div></td>
                </tr>`;
            });
        });
        tbody.innerHTML = html || '<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:1.5rem;">Aún no hay bobinas registradas.</td></tr>';
        const banner = document.getElementById("lowSpoolAlertBanner");
        const textEl = document.getElementById("lowSpoolAlertText");
        if (banner && textEl) {
            banner.classList.toggle("active", lowSpools.length > 0);
            textEl.innerHTML = lowSpools.length ? `<strong>⚠️ Materiales cerca de acabarse (umbral ≤ ${threshold}):</strong> Revisa para comprar: ` + lowSpools.join(" • ") : "";
        }
    }

    function editFilamentStock(id) {
        const f = findFilament(id);
        if (!f) return;
        const v = prompt(`Cantidad restante de ${f.brand} (${f.colorName}) en ${materialUnit(f)}:`, Math.round(Number(f.remainingWeight) || 0));
        if (v === null) return;
        const n = Number(v);
        if (!isFinite(n) || n < 0) { showToast("⚠️ Valor no válido"); return; }
        f.remainingWeight = Math.round(n);
        if (f.remainingWeight > (Number(f.initialWeight) || 0)) f.initialWeight = f.remainingWeight;
        saveData();
        renderFilamentRows();
        showToast("✅ Cantidad actualizada");
    }

    function populateSupplyCategorySelects() {
        const sel = document.getElementById("supCategory");
        if (!sel) return;
        const prev = sel.value;
        const cats = supplyCategoriesInUse(appData.otherMaterials || []);
        sel.innerHTML = cats.map(c => `<option value="${esc(c)}">${catIcon(c)} ${esc(c)}</option>`).join("") + '<option value="__new__">➕ Nueva categoría…</option>';
        if (prev && [...sel.options].some(o => o.value === prev)) sel.value = prev;
        onSupCategoryChange();
    }

    function onSupCategoryChange() {
        const sel = document.getElementById("supCategory");
        const grp = document.getElementById("supNewCategoryGroup");
        if (sel && grp) grp.style.display = sel.value === "__new__" ? "flex" : "none";
    }

    function addSupplyItem() {
        const name = document.getElementById("supName").value.trim();
        if (!name) { showToast("⚠️ Escribe el nombre del insumo"); return; }
        let category = document.getElementById("supCategory").value;
        if (category === "__new__") {
            category = document.getElementById("supNewCategory").value.trim();
            if (!category) { showToast("⚠️ Escribe el nombre de la nueva categoría"); return; }
        }
        if (!appData.settings.supplyCategories.includes(category)) appData.settings.supplyCategories.push(category);
        if (!Array.isArray(appData.otherMaterials)) appData.otherMaterials = [];
        appData.otherMaterials.push({
            id: Date.now(), name, category,
            unit: document.getElementById("supUnit").value || "unidad",
            stock: Math.max(0, numVal("supStock")),
            unitCost: Math.max(0, numVal("supUnitCost")),
            minStock: Math.max(0, numVal("supMinStock", 5)),
            colorName: document.getElementById("supColorName").value.trim(),
            colorHex: document.getElementById("supColorHex").value || "#94a3b8"
        });
        openInvCats[category] = true;
        ["supName", "supNewCategory", "supColorName"].forEach(id => setVal(id, ""));
        setVal("supCategory", category);
        saveData();
        showToast(`✅ ${name} guardado en ${category}`);
    }

    function renderOtherMaterials() {
        populateSupplyCategorySelects();
        const wrap = document.getElementById("otherMaterialsByCategory");
        if (!wrap) return;
        const list = appData.otherMaterials || [];
        if (!list.length) {
            wrap.innerHTML = '<div class="stat-sub" style="padding:1rem 0;">Aún no hay otros materiales registrados.</div>';
            return;
        }
        const cats = supplyCategoriesInUse(list);
        const catOptions = sel => cats.map(c => `<option value="${esc(c)}" ${c === sel ? "selected" : ""}>${esc(c)}</option>`).join("");
        wrap.innerHTML = cats.map(cat => {
            const items = list.filter(m => m.category === cat);
            if (!items.length) return "";
            const low = items.filter(isSupplyLow).length;
            const open = openInvCats[cat] !== false;
            const rows = items.map(m => `
                <tr>
                    <td><span class="color-dot" style="background-color:${esc(m.colorHex || "#94a3b8")}"></span><strong>${esc(m.name)}</strong>${m.colorName ? ` <small style="color:var(--text-muted)">(${esc(m.colorName)})</small>` : ""}</td>
                    <td><div style="display:flex; gap:0.3rem; align-items:center;">
                        <button type="button" class="btn btn-outline btn-sm" title="Restar 1" onclick="adjustOtherMaterialStock(${Number(m.id)}, -1)">−</button>
                        <input type="number" min="0" style="width:72px;" value="${Number(m.stock) || 0}" onchange="updateSupplyField('${esc(m.id)}', 'stock', this.value)" aria-label="Stock">
                        <button type="button" class="btn btn-outline btn-sm" title="Sumar 1" onclick="adjustOtherMaterialStock(${Number(m.id)}, 1)">+</button>
                        <span class="stock-chip ${isSupplyLow(m) ? "low" : ""}">${esc(m.unit || "und")}</span></div></td>
                    <td><input type="number" min="0" step="50" style="width:100px;" value="${Number(m.unitCost) || 0}" onchange="updateSupplyField('${esc(m.id)}', 'unitCost', this.value)" aria-label="Costo por unidad"></td>
                    <td><input type="number" min="0" style="width:66px;" value="${Number(m.minStock) || 0}" onchange="updateSupplyField('${esc(m.id)}', 'minStock', this.value)" aria-label="Stock mínimo"></td>
                    <td><select onchange="updateSupplyField('${esc(m.id)}', 'category', this.value)">${catOptions(m.category)}</select></td>
                    <td><button type="button" class="btn btn-danger btn-sm" onclick="deleteOtherMaterial(${Number(m.id)})">🗑️</button></td>
                </tr>`).join("");
            return `<details class="supply-cat" ${open ? "open" : ""} data-cat="${esc(cat)}" ontoggle="openInvCats[this.dataset.cat] = this.open">
                <summary><span class="cat-name">${catIcon(cat)} ${esc(cat)}</span><span class="cat-count">${items.length} artículo(s)${low ? ` · <span style="color:#e2a9a2">${low} por debajo del mínimo</span>` : ""}</span></summary>
                <div class="table-responsive"><table class="inv-cat-table"><thead><tr><th>Insumo</th><th>Stock</th><th>Costo/Und</th><th>Mínimo</th><th>Categoría</th><th>Acción</th></tr></thead><tbody>${rows}</tbody></table></div>
            </details>`;
        }).join("");
    }

    function updateSupplyField(id, field, value) {
        const m = findSupply(id);
        if (!m) return;
        if (field === "category") m.category = String(value || "Otros");
        else m[field] = Math.max(0, Number(value) || 0);
        saveData();
    }

    // ---------- Pedidos ----------
    function renderOrders() {
        const tbody = document.getElementById("ordersTableBody");
        if (!tbody) return;
        const search = normText(document.getElementById("searchOrderInput").value);
        const statusFilter = document.getElementById("filterOrderStatus").value;
        const filtered = appData.orders.filter(o => {
            const matchText = normText(o.client).includes(search) || normText(o.project).includes(search);
            return matchText && (statusFilter === "TODOS" || o.status === statusFilter);
        });
        if (!filtered.length) {
            tbody.innerHTML = '<tr><td colspan="11" style="text-align:center; color:var(--text-muted); padding:2rem;">No hay pedidos que coincidan con el filtro actual.</td></tr>';
            return;
        }
        tbody.innerHTML = filtered.map(o => {
            const p = o.calcParams || {};
            let badges = "";
            if (p.printMode === "resin") badges += `<span class="tag-pill tag-nfc">💧 Resina SLA</span>`;
            if (p.hasNfc) badges += `<span class="tag-pill tag-nfc">📲 ${Number(p.nfcCount) || 1} NFC</span>`;
            if (p.hasResin) badges += `<span class="tag-pill tag-resina">✨ Logo resina ${p.coatingType === "uv" ? "UV" : "A+B"} (${Number(p.resinGrams) || 7}g)</span>`;
            if (Array.isArray(p.extraCostItems) && p.extraCostItems.length) badges += `<span class="tag-pill" title="${esc(p.extraCostItems.map(i => `${i.name} ×${i.qty}`).join(", "))}">🔩 ${p.extraCostItems.length} insumo(s)</span>`;
            const materialHtml = Array.isArray(o.filamentsUsed) && o.filamentsUsed.length
                ? o.filamentsUsed.map(f => `<div style="font-size:0.82rem; margin-bottom:2px;"><span class="color-dot" style="background-color:${esc(f.colorHex || "#94a3b8")}; width:10px; height:10px;"></span>${esc(f.filamentName)}: <strong>${Number(f.gramsTotal) || 0}${f.unit || "g"}</strong></div>`).join("")
                : `${esc(o.filamentName)}<br><small style="color:var(--text-muted)">${Number(o.gramsTotal) || 0}g</small>`;
            const statuses = ["Cotizado", "En Impresión", "Post-procesado", "Listo", "Entregado", "Cancelado"];
            return `
            <tr>
                <td>${esc(o.date)}</td>
                <td><strong>${esc(o.client)}</strong></td>
                <td><div>${esc(o.project)}</div>${badges ? `<div>${badges}</div>` : ""}</td>
                <td>${Number(o.quantity) || 1}</td>
                <td>${materialHtml}</td>
                <td>${Number(o.hoursTotal) || 0} h</td>
                <td>${formatMoney(o.baseCost)}</td>
                <td><strong>${formatMoney(o.totalPrice)}</strong></td>
                <td style="color:var(--accent); font-weight:600;">${formatMoney(o.profit)}</td>
                <td><select onchange="updateOrderStatus(${Number(o.id)}, this.value)" style="padding:0.3rem; font-size:0.8rem;">${statuses.map(s => `<option value="${s}" ${o.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></td>
                <td><div style="display:flex; gap:0.35rem; flex-wrap:nowrap;">
                    <button type="button" class="btn btn-primary btn-sm" title="Edición rápida de precio, cliente o cantidad" onclick="openQuickEditModal(${Number(o.id)})">✏️</button>
                    <button type="button" class="btn btn-outline btn-sm" title="Reabrir en la Calculadora" onclick="editOrderInCalculator(${Number(o.id)})">🧮</button>
                    <button type="button" class="btn btn-outline btn-sm" title="Descargar la cotización en PDF" aria-label="Descargar la cotización en PDF" onclick="downloadOrderQuote(${Number(o.id)})">⬇️</button>
                    <button type="button" class="btn btn-outline btn-sm" title="Imprimir la cotización" aria-label="Imprimir la cotización" onclick="printOrderQuote(${Number(o.id)})">🖨️</button>
                    <button type="button" class="btn btn-outline btn-sm" title="${o.stockDeducted ? "Ya se descontó del inventario" : "Descontar material e insumos del inventario"}" onclick="deductOrderFilament(${Number(o.id)})">${o.stockDeducted ? "✓ stock" : "📦 −stock"}</button>
                    <button type="button" class="btn btn-danger btn-sm" title="Eliminar pedido" onclick="deleteOrder(${Number(o.id)})">🗑️</button>
                </div></td>
            </tr>`;
        }).join("");
    }

    function deductOrderFilament(orderId) {
        const ord = appData.orders.find(o => Number(o.id) === Number(orderId));
        if (!ord) return;
        if (ord.stockDeducted && !confirm("Este pedido ya se descontó del inventario. ¿Quieres descontarlo otra vez?")) return;
        const qty = Math.max(1, Number(ord.quantity) || 1);
        const p = ord.calcParams || {};
        const done = [];
        if (Array.isArray(ord.filamentsUsed) && ord.filamentsUsed.length) {
            ord.filamentsUsed.forEach(used => {
                const fil = findFilament(used.filamentId);
                if (fil && used.gramsTotal > 0) {
                    fil.remainingWeight = Math.max(0, (Number(fil.remainingWeight) || 0) - used.gramsTotal);
                    done.push(`${used.gramsTotal}${materialUnit(fil)} de ${fil.colorName}`);
                }
            });
        } else {
            const fil = findFilament(ord.filamentId);
            if (fil) {
                fil.remainingWeight = Math.max(0, (Number(fil.remainingWeight) || 0) - (Number(ord.gramsTotal) || 0));
                done.push(`${ord.gramsTotal}g de ${fil.brand}`);
            }
        }
        (p.extraCostItems || []).forEach(item => {
            if (item.materialId === null || item.materialId === undefined) return;
            const m = findSupply(item.materialId);
            const used = (Number(item.qty) || 0) * qty;
            if (m && used > 0) {
                m.stock = Math.max(0, (Number(m.stock) || 0) - used);
                done.push(`${used} ${m.unit || "und"} de ${m.name}`);
            }
        });
        if (p.hasResin && p.coatMaterialId) {
            const f = findFilament(p.coatMaterialId);
            const used = Math.round((Number(p.resinGrams) || 0) * qty);
            if (f && used > 0) {
                f.remainingWeight = Math.max(0, (Number(f.remainingWeight) || 0) - used);
                done.push(`${used}g de resina ${f.brand}`);
            }
        }
        if (!done.length) { showToast("⚠️ No se encontró material del inventario asociado a este pedido"); return; }
        ord.stockDeducted = true;
        saveData();
        renderFilamentRows();
        showToast(`📦 Descontado: ${done.join(", ")}`);
    }

    // ---------- Clientes ----------
    function getClientDirectory() {
        const map = new Map();
        (appData.clients || []).forEach(c => map.set(normText(c.name), { record: c, name: c.name, orders: [], total: 0, last: "" }));
        (appData.orders || []).forEach(o => {
            const key = normText(o.client);
            if (!key) return;
            if (!map.has(key)) map.set(key, { record: null, name: o.client, orders: [], total: 0, last: "" });
            const e = map.get(key);
            e.orders.push(o);
            if (normText(o.status) !== "cancelado") e.total += Number(o.totalPrice) || 0;
            if (String(o.date || "") > e.last) e.last = String(o.date || "");
        });
        return [...map.values()];
    }

    function findClientRecord(name) {
        const key = normText(name);
        return (appData.clients || []).find(c => normText(c.name) === key) || null;
    }

    function renderClients() {
        populateClientDatalist();
        const tbody = document.getElementById("clientsTableBody");
        if (!tbody) return;
        const term = normText((document.getElementById("searchClientInput") || {}).value);
        lastClientDir = getClientDirectory()
            .filter(c => !term || normText(`${c.name} ${c.record ? `${c.record.phone} ${c.record.email} ${c.record.city}` : ""}`).includes(term))
            .sort((a, b) => b.last.localeCompare(a.last) || a.name.localeCompare(b.name));
        setText("clientsCount", `${lastClientDir.length} cliente(s)`);
        if (!lastClientDir.length) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--text-muted); padding:2rem;">Aún no hay clientes. Se agregan solos al guardar una cotización.</td></tr>';
            return;
        }
        tbody.innerHTML = lastClientDir.map((c, i) => {
            const r = c.record || {};
            const contact = [r.phone ? `📱 ${esc(r.phone)}` : "", r.email ? `✉️ ${esc(r.email)}` : ""].filter(Boolean).join("<br>") || '<span style="color:var(--text-muted)">—</span>';
            return `
            <tr>
                <td><strong>${esc(c.name)}</strong>${r.city ? `<br><small style="color:var(--text-muted)">${esc(r.city)}</small>` : ""}${!c.record ? '<br><small style="color:var(--text-muted)">Sin ficha de contacto</small>' : ""}${r.notes ? `<br><small style="color:var(--text-muted)">📝 ${esc(r.notes)}</small>` : ""}</td>
                <td>${contact}</td>
                <td>${c.orders.length}</td>
                <td class="sensitive-finance">${formatMoney(c.total)}</td>
                <td>${esc(c.last || "—")}</td>
                <td><div class="client-actions">
                    <button type="button" class="btn btn-outline btn-sm" title="Editar ficha" onclick="editClientAt(${i})">✏️</button>
                    ${r.phone ? `<button type="button" class="btn btn-outline btn-sm" title="Escribir por WhatsApp" onclick="whatsAppClientAt(${i})">💬</button>` : ""}
                    <button type="button" class="btn btn-outline btn-sm" title="Ver sus pedidos" onclick="showClientOrdersAt(${i})">📋</button>
                    <button type="button" class="btn btn-primary btn-sm" title="Nueva cotización para este cliente" onclick="quoteForClientAt(${i})">🧮</button>
                    ${c.record ? `<button type="button" class="btn btn-danger btn-sm owner-only" title="Borrar ficha (no borra pedidos)" onclick="deleteClientAt(${i})">🗑️</button>` : ""}
                </div></td>
            </tr>`;
        }).join("");
    }

    function populateClientDatalist() {
        const dl = document.getElementById("clientsDatalist");
        if (!dl) return;
        dl.innerHTML = getClientDirectory().map(c => `<option value="${esc(c.name)}"></option>`).join("");
    }

    function clearClientForm() {
        ["cliEditId", "cliName", "cliPhone", "cliEmail", "cliCity", "cliNotes"].forEach(id => setVal(id, ""));
        setText("cliFormTitle", "➕ Nuevo cliente");
    }

    function saveClient() {
        const name = document.getElementById("cliName").value.trim();
        if (!name) { showToast("⚠️ Escribe el nombre del cliente"); return; }
        if (!Array.isArray(appData.clients)) appData.clients = [];
        const editId = document.getElementById("cliEditId").value;
        let rec = editId ? appData.clients.find(c => String(c.id) === editId) : findClientRecord(name);
        const data = {
            name,
            phone: document.getElementById("cliPhone").value.trim(),
            email: document.getElementById("cliEmail").value.trim(),
            city: document.getElementById("cliCity").value.trim(),
            notes: document.getElementById("cliNotes").value.trim()
        };
        if (rec) {
            const oldKey = normText(rec.name);
            if (oldKey !== normText(name)) {
                appData.orders.forEach(o => { if (normText(o.client) === oldKey) o.client = name; });
            }
            Object.assign(rec, data);
        } else {
            appData.clients.push(Object.assign({ id: Date.now() }, data));
        }
        clearClientForm();
        saveData();
        showToast(`👥 Cliente ${name} guardado`);
    }

    function editClientAt(i) {
        const c = lastClientDir[i];
        if (!c) return;
        const r = c.record || {};
        setVal("cliEditId", r.id || "");
        setVal("cliName", c.name);
        setVal("cliPhone", r.phone || "");
        setVal("cliEmail", r.email || "");
        setVal("cliCity", r.city || "");
        setVal("cliNotes", r.notes || "");
        setText("cliFormTitle", `✏️ Editar cliente: ${c.name}`);
        window.scrollTo({ top: 0, behavior: "smooth" });
        document.getElementById("cliName").focus();
    }

    function waNumber(phone) {
        let digits = String(phone || "").replace(/\D/g, "");
        if (digits.length === 10 && digits.startsWith("3")) digits = "57" + digits;
        return digits;
    }

    function whatsAppClientAt(i) {
        const c = lastClientDir[i];
        if (!c || !c.record || !c.record.phone) return;
        const text = `¡Hola ${c.name}! Te escribe ${appData.settings.businessName}.`;
        window.open(`https://wa.me/${waNumber(c.record.phone)}?text=${encodeURIComponent(text)}`, "_blank");
    }

    function showClientOrdersAt(i) {
        const c = lastClientDir[i];
        if (!c) return;
        setVal("searchOrderInput", c.name);
        setVal("filterOrderStatus", "TODOS");
        switchTab("pedidos");
    }

    function quoteForClientAt(i) {
        const c = lastClientDir[i];
        if (!c) return;
        switchTab("calculadora");
        setVal("calcClientName", c.name);
        calculateQuote();
    }

    function deleteClientAt(i) {
        if (!requireOwner()) return;
        const c = lastClientDir[i];
        if (!c || !c.record) return;
        if (!confirm(`¿Borrar la ficha de ${c.name}? Sus pedidos no se borran.`)) return;
        appData.clients = appData.clients.filter(r => r !== c.record);
        saveData();
        showToast("Ficha de cliente borrada");
    }

    // ---------- Cotización para WhatsApp y PDF ----------
    function quoteIncludesList(q) {
        const p = q.calcParams || {};
        const out = [];
        if (p.printMode === "resin" || q.printMode === "resin") {
            const f = q.filamentsUsed && q.filamentsUsed[0];
            out.push(`Impresión 3D en resina de alta definición${f ? ` (${f.filamentName})` : ""}`);
        } else {
            const names = (q.filamentsUsed || []).map(u => {
                const f = findFilament(u.filamentId);
                return f ? `${f.type} ${f.colorName}` : u.filamentName;
            });
            out.push(names.length > 1 ? `Impresión 3D multicolor: ${names.join(" + ")}` : `Impresión 3D en ${names[0] || q.filamentName || "filamento"}`);
        }
        if (p.hasNfc) out.push(`${Number(p.nfcCount) || 1} chip(s) NFC programado(s) por unidad`);
        if (p.hasResin) out.push(`Logo con acabado en resina ${p.coatingType === "uv" ? "UV" : "epóxica"} (efecto cristal)`);
        if (Array.isArray(p.extraCostItems) && p.extraCostItems.length) {
            out.push("Incluye: " + p.extraCostItems.filter(i => Number(i.qty) > 0).map(i => `${i.name}${Number(i.qty) > 1 ? ` ×${i.qty}` : ""}`).join(", "));
        }
        if (Number(p.designHours) > 0) out.push("Diseño / modelado 3D personalizado");
        return out;
    }

    function buildQuoteText(q) {
        const lines = [
            `👋 ¡Hola *${q.client}*! Te comparto la cotización de *${appData.settings.businessName}*:`,
            ``,
            `🧊 *Proyecto:* ${q.project}`,
            `📦 *Cantidad:* ${q.quantity} unidad(es)`
        ];
        quoteIncludesList(q).forEach(item => lines.push(`✅ ${item}`));
        lines.push(`💵 *Valor Unitario:* ${formatMoney(q.totalPrice / (q.quantity || 1))}`);
        lines.push(`💰 *Total a Pagar:* *${formatMoney(q.totalPrice)}*`);
        if (Number(q.shipping) > 0) lines.push(`🚚 Incluye envío y empaque`);
        const depPct = Number(appData.settings.depositPct) || 0;
        if (depPct > 0 && depPct < 100) lines.push(`💵 *Abono para iniciar (${depPct}%):* ${formatMoney(q.totalPrice * depPct / 100)} · Saldo contra entrega: ${formatMoney(q.totalPrice - q.totalPrice * depPct / 100)}`);
        lines.push(``);
        lines.push(`Quedo atento para iniciar la producción. ¡Gracias por tu confianza! 🚀`);
        return lines.join("\n");
    }

    function copyWhatsAppQuote() {
        calculateQuote();
        const text = buildQuoteText(currentQuote);
        const done = () => showToast("📲 Cotización copiada para pegar en WhatsApp");
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(() => prompt("Copia la cotización:", text));
        else prompt("Copia la cotización:", text);
    }

    function sendQuoteToClientWhatsApp() {
        calculateQuote();
        const rec = findClientRecord(currentQuote.client);
        const text = buildQuoteText(currentQuote);
        if (!rec || !rec.phone) {
            showToast("⚠️ Este cliente no tiene teléfono guardado. Agrégalo en Clientes; por ahora se copió el texto.");
            copyWhatsAppQuote();
            return;
        }
        window.open(`https://wa.me/${waNumber(rec.phone)}?text=${encodeURIComponent(text)}`, "_blank");
    }

    function buildPrintQuote(q, meta) {
        const s = appData.settings;
        const p = q.calcParams || {};
        const date = meta.date || localDateISO();
        const validity = Number(s.quoteValidityDays) || 15;
        const number = "COT-" + String(date).replace(/-/g, "") + "-" + String(meta.id || Date.now()).slice(-4);
        const client = findClientRecord(q.client);
        const qty = Math.max(1, Number(q.quantity) || 1);
        const tax = Number(p.tax) || 0;
        const total = Number(q.totalPrice) || 0;
        const beforeTax = tax > 0 ? total / (1 + tax / 100) : total;
        const contact = [s.businessTaxId ? `NIT / CC ${esc(s.businessTaxId)}` : "", esc(s.businessPhone), esc(s.businessEmail), esc(s.businessAddress)].filter(Boolean).join(" · ");
        return `
            <div class="pq-head">
                <div class="pq-brand">${s.companyLogoDataUrl ? `<img src="${s.companyLogoDataUrl}" alt="">` : ""}<div><h1>${esc(s.businessName)}</h1>${contact ? `<p>${contact}</p>` : ""}</div></div>
                <div class="pq-meta"><h2>COTIZACIÓN</h2><div><strong>N.º</strong> ${number}</div><div><strong>Fecha:</strong> ${esc(date)}</div><div><strong>Válida hasta:</strong> ${addDaysISO(date, validity)}</div></div>
            </div>
            <div class="pq-client"><small>CLIENTE</small><strong>${esc(q.client)}</strong>${client ? [client.phone, client.email, client.city].filter(Boolean).map(esc).join(" · ") : ""}</div>
            <table>
                <thead><tr><th>Descripción</th><th>Cant.</th><th>Valor unitario</th><th>Total</th></tr></thead>
                <tbody><tr>
                    <td><strong>${esc(q.project)}</strong><ul>${quoteIncludesList(q).map(i => `<li>${esc(i)}</li>`).join("")}</ul></td>
                    <td>${qty}</td><td>${formatMoney(beforeTax / qty)}</td><td>${formatMoney(beforeTax)}</td>
                </tr></tbody>
            </table>
            <div class="pq-totals">
                ${tax > 0 ? `<div><span>Subtotal</span><span>${formatMoney(beforeTax)}</span></div><div><span>IVA (${tax}%)</span><span>${formatMoney(total - beforeTax)}</span></div>` : ""}
                <div class="pq-grand"><span>TOTAL</span><span>${formatMoney(total)}</span></div>
                ${Number(p.discount) > 0 ? `<div class="pq-note">Incluye un descuento especial del ${Number(p.discount)}%.</div>` : ""}
                ${Number(p.volDiscount) > 0 ? `<div class="pq-note">Incluye un descuento por cantidad del ${Number(p.volDiscount)}%.</div>` : ""}
                ${Number(q.shipping) > 0 ? `<div class="pq-note">Incluye envío y empaque.</div>` : ""}
                ${(() => { const d = Number(s.depositPct) || 0; return d > 0 && d < 100 ? `<div><span>Abono para iniciar (${d}%)</span><span>${formatMoney(total * d / 100)}</span></div><div><span>Saldo contra entrega</span><span>${formatMoney(total - total * d / 100)}</span></div>` : ""; })()}
            </div>
            <div class="pq-terms"><strong>Condiciones</strong><p>${esc(s.quoteTerms || "").replace(/\n/g, "<br>")}</p><p>Esta cotización es válida por ${validity} días.</p></div>
            <div class="pq-foot">Gracias por tu confianza · ${esc(s.businessName)}</div>`;
    }

    function printQuoteDoc(q, meta) {
        if (!TridexCloud.allow("pdf")) return;
        const el = document.getElementById("printQuote");
        if (!el) return;
        el.innerHTML = buildPrintQuote(q, meta || {});
        if (typeof translateSubtree === "function") translateSubtree(el);
        document.body.classList.add("printing-quote");
        setTimeout(() => window.print(), 60);
    }

    async function downloadQuoteDoc(q, meta) {
        if (!TridexCloud.allow("pdf")) return;
        const el = document.createElement("div");
        el.innerHTML = buildPrintQuote(q, meta || {});
        translateSubtree(el);
        const en = currentLanguage === "en";
        const number = ((el.querySelector(".pq-meta div") || {}).textContent || "").match(/COT-[\d-]+/);
        showToast(en ? "Preparing the PDF…" : "Preparando el PDF…");
        try {
            await QuotePdf.download(el, [en ? "Quote" : "Cotizacion", q.client, number ? number[0] : ""]);
            showToast(en ? "⬇️ PDF downloaded" : "⬇️ PDF descargado");
        } catch (e) {
            console.error("quote-pdf", e);
            showToast(en ? "⚠️ The PDF could not be created. Check your connection and try again." : "⚠️ No se pudo crear el PDF. Revisa tu conexión e intenta de nuevo.");
        }
    }

    function downloadCurrentQuote() {
        calculateQuote();
        downloadQuoteDoc(currentQuote, { id: editingOrderId || Date.now(), date: localDateISO() });
    }

    function downloadOrderQuote(orderId) {
        const o = appData.orders.find(x => Number(x.id) === Number(orderId));
        if (o) downloadQuoteDoc(o, { id: o.id, date: o.date });
    }

    function printCurrentQuote() {
        calculateQuote();
        printQuoteDoc(currentQuote, { id: editingOrderId || Date.now(), date: localDateISO() });
    }

    function printOrderQuote(orderId) {
        const o = appData.orders.find(x => Number(x.id) === Number(orderId));
        if (o) printQuoteDoc(o, { id: o.id, date: o.date });
    }

    window.addEventListener("afterprint", () => document.body.classList.remove("printing-quote"));

    // ---------- Configuración ----------
    function renderSettings() {
        syncBusinessNameUI();
        syncCompanyLogoUI();
        const s = appData.settings;
        setVal("cfgCurrency", s.currencyCode || "COP");
        setVal("cfgKwhCost", s.kwhCost);
        setVal("cfgDesignRate", s.designRate);
        setVal("cfgLaborRate", s.laborRate);
        setVal("cfgLowSpoolGrams", s.lowSpoolThreshold !== undefined ? s.lowSpoolThreshold : 150);
        setVal("cfgBusinessPhone", s.businessPhone || "");
        setVal("cfgBusinessEmail", s.businessEmail || "");
        setVal("cfgBusinessAddress", s.businessAddress || "");
        setVal("cfgBusinessTaxId", s.businessTaxId || "");
        setVal("cfgQuoteValidity", s.quoteValidityDays || 15);
        setVal("cfgQuoteTerms", s.quoteTerms || "");
        setVal("cfgDryerWatts", s.dryerWatts !== undefined ? s.dryerWatts : 50);
        setVal("cfgMinOrder", s.minOrderPrice || 0);
        setVal("cfgCommission", s.commissionPct || 0);
        setVal("cfgDepositPct", s.depositPct !== undefined ? s.depositPct : 50);
        setVal("cfgVolMinQty", s.volMinQty || 0);
        setVal("cfgVolPct", s.volPct || 0);
        renderCalcTemplates();
        const tbody = document.getElementById("printersTableBody");
        if (!tbody) return;
        tbody.innerHTML = appData.printers.map(p => `
            <tr>
                <td><strong>${esc(p.name)}</strong></td>
                <td>${(p.type || "fdm") === "resin" ? "💧 Resina" : "🧵 FDM"}</td>
                <td>${Number(p.watts) || 0} W</td>
                <td>${formatMoney((Number(p.cost) || 0) / (Number(p.lifespanHours) || 4000))} / h</td>
                <td><input type="number" min="0" step="10" value="${Number(p.maintPerHour) || 0}" style="max-width:110px" title="Boquillas, cama, correas, FEP, pantalla… por hora de impresión" onchange="setPrinterMaint(${Number(p.id)}, this.value)"></td>
                <td><button type="button" class="btn btn-danger btn-sm" onclick="deletePrinter(${Number(p.id)})">🗑️</button></td>
            </tr>`).join("");
    }

    function saveSettings() {
        if (!requireOwner()) return;
        const s = appData.settings;
        s.businessName = document.getElementById("cfgBusinessName").value.trim() || "Mi Estudio 3D";
        s.currencyCode = document.getElementById("cfgCurrency").value || "COP";
        // (la moneda también se guarda sola al cambiarla, ver onchange en cfgCurrency)
        s.kwhCost = numVal("cfgKwhCost", 950) || 950;
        s.designRate = numVal("cfgDesignRate", 25000);
        s.laborRate = numVal("cfgLaborRate", 15000);
        s.lowSpoolThreshold = Math.max(10, numVal("cfgLowSpoolGrams", 150));
        s.businessPhone = document.getElementById("cfgBusinessPhone").value.trim();
        s.businessEmail = document.getElementById("cfgBusinessEmail").value.trim();
        s.businessAddress = document.getElementById("cfgBusinessAddress").value.trim();
        s.businessTaxId = document.getElementById("cfgBusinessTaxId").value.trim();
        s.quoteValidityDays = Math.max(1, numVal("cfgQuoteValidity", 15));
        s.quoteTerms = document.getElementById("cfgQuoteTerms").value.trim();
        s.dryerWatts = Math.max(0, numVal("cfgDryerWatts", 50));
        s.minOrderPrice = Math.max(0, numVal("cfgMinOrder", 0));
        const prevCommission = Number(s.commissionPct) || 0;
        s.commissionPct = Math.min(60, Math.max(0, numVal("cfgCommission", 0)));
        if (numVal("calcCommission") === prevCommission) setVal("calcCommission", s.commissionPct);
        s.depositPct = Math.min(100, Math.max(0, numVal("cfgDepositPct", 50)));
        s.volMinQty = Math.max(0, Math.round(numVal("cfgVolMinQty", 0)));
        s.volPct = Math.min(90, Math.max(0, numVal("cfgVolPct", 0)));
        saveData();
        syncBusinessNameUI();
        showToast("⚙️ Configuración actualizada");
    }

    function addPrinter() {
        if (!requireOwner()) return;
        if (!TridexCloud.allow("printers")) return;
        appData.printers.push({
            id: Date.now(),
            name: document.getElementById("prtName").value.trim() || "Nueva Impresora 3D",
            type: document.getElementById("prtType").value === "resin" ? "resin" : "fdm",
            watts: numVal("prtWatts", 180) || 180,
            cost: numVal("prtCost", 1500000) || 1500000,
            lifespanHours: numVal("prtLifespan", 4000) || 4000,
            maintPerHour: Math.max(0, numVal("prtMaint", 0))
        });
        setVal("prtName", "");
        saveData();
        populatePrinterSelect();
        showToast("🖨️ Impresora agregada");
    }

    function setPrinterMaint(id, value) {
        if (!requireOwner()) return;
        const p = appData.printers.find(x => Number(x.id) === Number(id));
        if (!p) return;
        p.maintPerHour = Math.max(0, Number(value) || 0);
        saveData();
        calculateQuote();
        showToast("🛠️ Mantenimiento por hora actualizado");
    }

    function renderCalcTemplates() {
        const sel = document.getElementById("calcTemplateSelect");
        if (!sel) return;
        const prev = sel.value;
        const list = appData.templates || [];
        sel.innerHTML = list.length
            ? list.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("")
            : '<option value="">Todavía no tienes plantillas</option>';
        if (prev && list.some(t => String(t.id) === prev)) sel.value = prev;
    }

    function saveCalcTemplate() {
        calculateQuote();
        const suggested = document.getElementById("calcProjectName").value.trim();
        const name = (prompt("Nombre de la plantilla (por ejemplo, Llavero estándar):", suggested) || "").trim();
        if (!name) return;
        if (!Array.isArray(appData.templates)) appData.templates = [];
        const data = JSON.parse(JSON.stringify(currentQuote));
        data.client = "";
        const existing = appData.templates.find(t => normText(t.name) === normText(name));
        if (existing) { existing.data = data; existing.updated = localDateISO(); }
        else appData.templates.push({ id: Date.now(), name, data, updated: localDateISO() });
        saveData();
        renderCalcTemplates();
        const ex = appData.templates.find(t => normText(t.name) === normText(name));
        if (ex) setVal("calcTemplateSelect", ex.id);
        showToast(existing ? "📁 Plantilla actualizada" : "📁 Plantilla guardada");
    }

    function loadCalcTemplate() {
        const id = (document.getElementById("calcTemplateSelect") || {}).value;
        const tpl = (appData.templates || []).find(t => String(t.id) === String(id));
        if (!tpl) { showToast("⚠️ Primero guarda una plantilla"); return; }
        cancelEditOrderInCalculator(false);
        fillCalculatorFromOrder(Object.assign({}, tpl.data, { client: "" }));
        showToast(`📂 Plantilla “${tpl.name}” cargada. Escribe el cliente y ajusta la cantidad.`);
    }

    function deleteCalcTemplate() {
        const id = (document.getElementById("calcTemplateSelect") || {}).value;
        const tpl = (appData.templates || []).find(t => String(t.id) === String(id));
        if (!tpl) return;
        if (!confirm(`¿Borrar la plantilla “${tpl.name}”? Esta acción no se puede deshacer.`)) return;
        appData.templates = appData.templates.filter(t => t !== tpl);
        saveData();
        renderCalcTemplates();
        showToast("Plantilla borrada");
    }

    function updateAllViews() {
        renderSettings();
        renderCalcOtherCostRows();
        populateResinSelects();
        renderOrders();
        renderInventory();
        renderOtherMaterials();
        renderOtherMatRows();
        renderFinances();
        renderDashboard();
        renderClients();
        populateExpenseInventoryTargets();
        populateExpenseOtherMatTargets();
        populateCalcOtherMaterials();
        calculateQuote();
        applyRolePermissions();
        applyTranslations();
    }

    Object.assign(I18N_ES_EN, {
        "Piezas por cama (FDM)": "Parts per bed (FDM)", "Preparación por impresión (min)": "Setup per print (min)",
        "Secado de filamento (horas)": "Filament drying (hours)", "5. Venta y entrega": "5. Sale and delivery",
        "Envío y empaque (por pedido)": "Shipping and packing (per order)", "Comisión de venta o pago (%)": "Sales or payment fee (%)",
        "Recargo por urgencia (%)": "Rush surcharge (%)", "📁 Plantillas de productos": "📁 Product templates",
        "Guarda la configuración de un producto que vendes seguido (por ejemplo, “Llavero estándar”) y cárgala con un clic.": "Save the setup of a product you sell often (e.g. “Standard keychain”) and load it in one click.",
        "Plantilla guardada": "Saved template", "📂 Cargar plantilla": "📂 Load template", "💾 Guardar cotización actual como plantilla": "💾 Save current quote as template",
        "🗑️ Borrar plantilla": "🗑️ Delete template", "Todavía no tienes plantillas": "No templates yet", "🚚 Envío y empaque": "🚚 Shipping and packing",
        "💳 Comisión de venta o pago (": "💳 Sales or payment fee (", "Margen real sobre el precio": "Real margin on price",
        "Precio mínimo para no perder": "Break-even price", "Abono para iniciar (": "Deposit to start (",
        "Potencia del secador de filamento (W)": "Filament dryer power (W)", "Reglas de venta": "Sales rules",
        "Precio mínimo por pedido": "Minimum price per order", "Comisión habitual de venta o pago (%)": "Usual sales or payment fee (%)",
        "Abono para iniciar (%)": "Deposit to start (%)", "Descuento por cantidad: desde (unidades)": "Quantity discount: from (units)",
        "Descuento por cantidad (%)": "Quantity discount (%)", "Mantenimiento y repuestos por hora": "Maintenance and parts per hour",
        "Mantenimiento / Hora": "Maintenance / hour", "Estas reglas se cambian en Configuración.": "Change these rules in Settings."
    });

    // Traducciones de los textos nuevos (v15)
    Object.assign(I18N_ES_EN, {
        "Operación": "Operations", "Taller": "Workshop", "Negocio": "Business", "Resumen": "Overview", "Clientes": "Customers",
        "Respaldo": "Backup", "Tus datos se guardan en la nube con tu cuenta. Puedes descargar una copia cuando quieras con “Guardar Copia”.": "Your data is saved in the cloud with your account. Download a copy anytime with “Backup data”.",
        "Resumen del taller": "Workshop overview", "Ventas, pedidos en curso y alertas de inventario de un vistazo.": "Sales, orders in progress and inventory alerts at a glance.",
        "Calcula el precio de piezas en filamento o resina, con acabados e insumos.": "Price filament or resin parts, including finishes and supplies.",
        "Sigue cada pedido desde la cotización hasta la entrega.": "Track every order from quote to delivery.",
        "Datos de contacto e historial de compras de cada cliente.": "Contact details and purchase history for each customer.",
        "Filamentos, resinas e insumos organizados por categoría.": "Filament, resin and supplies organized by category.",
        "Ventas, costos, gastos y ganancia por periodo.": "Sales, costs, expenses and profit by period.",
        "Tarifas, impresoras, marca, cotizaciones y accesos.": "Rates, printers, branding, quotes and access.",
        "🧮 Nueva cotización": "🧮 New quote", "👥 Nuevo cliente": "👥 New customer", "🔩 Agregar insumo": "🔩 Add supply", "🧾 Registrar compra o gasto": "🧾 Record purchase or expense",
        "Ventas del mes": "Sales this month", "Ganancia del mes": "Profit this month", "Pedidos activos": "Active orders", "Por cobrar (confirmados)": "Receivable (confirmed)",
        "🛠️ Pedidos en el taller": "🛠️ Orders in the workshop", "Ver todos": "View all", "Nada aquí por ahora.": "Nothing here yet.", "Listo para entregar": "Ready for pickup",
        "📈 Ventas y ganancia · últimos 6 meses": "📈 Sales and profit · last 6 months", "Ventas entregadas": "Delivered sales",
        "⚠️ Alertas de inventario": "⚠️ Inventory alerts", "Ir a inventario": "Go to inventory", "✅ Todo el inventario está por encima del mínimo.": "✅ All inventory is above the minimum.",
        "🕒 Últimos pedidos": "🕒 Latest orders", "⭐ Mejores clientes": "⭐ Top customers", "Pedidos": "Orders", "Total comprado": "Total purchased", "Total": "Total", "Aún no hay ventas entregadas.": "No delivered sales yet.",
        "2. Tipo de impresión, material y tiempo": "2. Print type, material and time", "🧵 Filamento (FDM)": "🧵 Filament (FDM)", "💧 Resina (SLA / MSLA)": "💧 Resin (SLA / MSLA)",
        "Colores del inventario": "Colors from inventory", "Resina del inventario": "Resin from inventory", "Costo por litro ": "Cost per liter", "ml por pieza (incluye soportes)": "ml per part (including supports)",
        "Piezas por placa": "Parts per build plate", "Alcohol IPA por placa (ml)": "IPA per build plate (ml)", "Costo del IPA por litro ": "IPA cost per liter",
        "Consumibles por placa (guantes, toallas, FEP)": "Consumables per plate (gloves, towels, FEP)", "Curado UV por placa (min)": "UV curing per plate (min)", "Potencia estación de lavado/curado (W)": "Wash/cure station power (W)",
        "Tiempo por placa (horas)": "Time per plate (hours)", "Tiempo por placa (minutos)": "Time per plate (minutes)",
        "Agrega una resina de impresión en Inventario": "Add a printing resin in Inventory",
        "✨ ¿Lleva logo con acabado en resina? (sticker o papel fotográfico + resina)": "✨ Logo with resin finish? (sticker or photo paper + resin)",
        "3. Opciones Especiales: NFC y logo con acabado en resina": "3. Special options: NFC and resin-finished logo",
        "Epóxica A+B": "Epoxy A+B", "Resina UV (un componente)": "UV resin (single component)", "Precio manual (sin vincular al inventario)": "Manual price (not linked to inventory)",
        "Gramos de resina UV por unidad": "UV resin grams per unit", "Costo del frasco de resina UV ": "UV resin bottle cost", "Costo del kit de resina A+B ": "A+B resin kit cost",
        "Contenido del frasco (g)": "Bottle contents (g)", "Contenido del kit A+B (g)": "A+B kit contents (g)", "Minutos bajo la lámpara UV por tanda": "Minutes under UV lamp per batch",
        "Piezas por tanda en la lámpara": "Parts per lamp batch", "Potencia de la lámpara UV (W)": "UV lamp power (W)", "Tiempo de aplicación (min/und)": "Application time (min/unit)",
        "Papel del logo": "Logo paper", "Papel sticker / adhesivo": "Sticker / adhesive paper", "Papel fotográfico": "Photo paper", "Sin papel (solo resina)": "No paper (resin only)",
        "Costo por hoja ": "Cost per sheet", "Logos por hoja": "Logos per sheet", "✨ Logo con acabado en resina (": "✨ Resin-finished logo (",
        "💧 Resina de impresión y lavado (": "💧 Printing resin and washing (", " totales)": " total)",
        "Insumos por categoría": "Supplies by category", "Buscar insumo…": "Search supply…", "Agregados a esta cotización": "Added to this quote",
        "＋ Agregar": "＋ Add", "✓ Actualizar": "✓ Update", "artículo(s)": "item(s)", "en esta cotización": "in this quote",
        "💬 Enviar al WhatsApp del cliente": "💬 Send to customer's WhatsApp", "⬇️ Descargar cotización en PDF": "⬇️ Download quote as PDF", "🖨️ Imprimir cotización": "🖨️ Print quote", "Descargar la cotización en PDF": "Download the quote as PDF", "Imprimir la cotización": "Print the quote", "Saldo contra entrega": "Balance on delivery", "Gracias por tu confianza": "Thank you for your trust", "Esta cotización es válida por ": "This quote is valid for ", " días.": " days.", "Fecha:": "Date:", "N.º": "No.", "Impresión 3D en resina de alta definición": "High-definition resin 3D print", "Impresión 3D multicolor: ": "Multicolor 3D print: ", "Impresión 3D en ": "3D print in ", "Diseño / modelado 3D personalizado": "Custom 3D design / modeling",
        "🔩 Nuevo insumo (argollas, imanes, empaque…)": "🔩 New supply (rings, magnets, packaging…)", "Nombre del insumo": "Supply name", "Nueva categoría": "New category", "Stock inicial": "Initial stock",
        "Stock mínimo (alerta)": "Minimum stock (alert)", "Color (opcional)": "Color (optional)", "➕ Guardar insumo": "➕ Save supply", "🔄 Recargar stock por lote": "🔄 Restock in batch",
        "📦 Insumos por categoría": "📦 Supplies by category", "Mínimo": "Minimum", "Contenido del frasco (ml)": "Bottle contents (ml)", "Contenido restante (ml)": "Remaining (ml)",
        "Precio pagado por el frasco ": "Price paid for the bottle", "Contenido del kit / frasco (g)": "Kit / bottle contents (g)", "Contenido restante (g)": "Remaining (g)",
        "Precio pagado por el kit / frasco ": "Price paid for the kit / bottle", "Precio pagado por la bobina ": "Price paid for the spool",
        "Filamento (FDM)": "Filament (FDM)", "Resina para impresión (SLA / MSLA)": "Printing resin (SLA / MSLA)", "Resina para acabados (logos)": "Finishing resin (logos)",
        "Resina estándar": "Standard resin", "Resina ABS-Like": "ABS-like resin", "Resina lavable en agua": "Water-washable resin", "Resina Tough / Flexible": "Tough / flexible resin",
        "Epóxica (2 componentes A+B)": "Epoxy (two-part A+B)", "Resina UV (un componente) para logos": "UV resin (single component) for logos",
        "🧵 Filamentos (FDM)": "🧵 Filament (FDM)", "💧 Resinas de impresión (SLA / MSLA)": "💧 Printing resins (SLA / MSLA)", "✨ Resinas para acabado de logos": "✨ Logo finishing resins",
        "👥 Tus clientes": "👥 Your customers", "Buscar cliente...": "Search customer...", "➕ Nuevo cliente": "➕ New customer", "Teléfono / WhatsApp": "Phone / WhatsApp", "Correo": "Email",
        "Ciudad": "City", "Notas": "Notes", "💾 Guardar cliente": "💾 Save customer", "Contacto": "Contact", "Último pedido": "Last order", "Sin ficha de contacto": "No contact card",
        "Aún no hay clientes. Se agregan solos al guardar una cotización.": "No customers yet. They are added automatically when you save a quote.",
        "Tipo de impresora": "Printer type", "🏷️ Marca, contacto y cotizaciones": "🏷️ Branding, contact and quotes", "Teléfono del negocio": "Business phone", "Correo del negocio": "Business email",
        "Dirección / ciudad": "Address / city", "NIT o cédula (opcional)": "Tax ID (optional)", "Validez de la cotización (días)": "Quote validity (days)", "Condiciones de la cotización": "Quote terms",
        "El nombre, el logo y estos datos aparecen en la cotización en PDF.": "Your name, logo and these details appear on the PDF quote.", "🔩 Insumos y accesorios (argollas, imanes, empaque)": "🔩 Supplies and accessories (rings, magnets, packaging)",
        "COTIZACIÓN": "QUOTE", "Descripción": "Description", "Valor unitario": "Unit price", "Condiciones": "Terms", "Válida hasta:": "Valid until:", "CLIENTE": "CUSTOMER"
    });

    (function (run) { if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", run); else run(); })(() => {
        setCoatingType("epoxy", true);
        populatePrinterSelect();
        renderFilamentRows();
        renderCalcOtherCostRows();
        updateCalcOtherCostsTotal();
        initOtherMatDraftRows();
        renderOtherMatRows();
        toggleExpenseInventoryPanel();
        updateAllViews();
        syncCompanyLogoUI();
        initBilingualUI();
        initAccessControl();
    });
