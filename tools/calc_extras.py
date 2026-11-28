# Extras del cotizador (nov 2026): piezas por cama FDM, preparación por impresión, secado,
# mantenimiento por hora, envío y empaque, comisión, urgencia, descuento por cantidad,
# precio mínimo, margen real / precio para no perder, abono y plantillas.
import sys


def rep(s, old, new, count=1):
    n = s.count(old)
    if n != count:
        sys.exit(f"calc_extras: found {n} (expected {count}): " + old[:90])
    return s.replace(old, new)


def apply(html, core):
    # ------------------------------------------------------------------ HTML
    # Sección 1: plantillas
    html = rep(html, """                        <div class="form-group">
                            <label>Impresora Utilizada</label>""", """                        <div class="form-group">
                            <label>Impresora Utilizada</label>""")
    html = rep(html, """                        <div class="form-group">
                            <label>% Margen de Fallos / Merma</label>
                            <input type="number" id="calcFailRate" value="8" min="0" max="100" oninput="calculateQuote()">
                        </div>
                    </div>""", """                        <div class="form-group">
                            <label>% Margen de Fallos / Merma</label>
                            <input type="number" id="calcFailRate" value="8" min="0" max="100" oninput="calculateQuote()">
                        </div>
                    </div>
                    <div class="form-grid">
                        <div class="form-group fdm-only-field">
                            <label>Piezas por cama (FDM)</label>
                            <input type="number" id="calcFdmPerPlate" value="1" min="1" step="1" oninput="calculateQuote()">
                        </div>
                        <div class="form-group">
                            <label>Preparación por impresión (min)</label>
                            <input type="number" id="calcSetupMin" value="5" min="0" step="1" oninput="calculateQuote()">
                        </div>
                        <div class="form-group fdm-only-field">
                            <label>Secado de filamento (horas)</label>
                            <input type="number" id="calcDryHours" value="0" min="0" step="0.5" oninput="calculateQuote()">
                        </div>
                    </div>
                    <div class="stat-sub" id="calcPlatesHint" style="margin-top:-0.25rem;"></div>""")

    # Sección 5: venta y entrega (antes del panel de resultados)
    html = rep(html, """                            <input type="number" id="calcTax" value="0" min="0" max="50" oninput="calculateQuote()">
                        </div>
                    </div>
                </div>
            </div>""", """                            <input type="number" id="calcTax" value="0" min="0" max="50" oninput="calculateQuote()">
                        </div>
                    </div>
                </div>

                <div class="card">
                    <div class="card-title">5. Venta y entrega</div>
                    <div class="form-grid">
                        <div class="form-group">
                            <label>Envío y empaque (por pedido)</label>
                            <input type="number" id="calcShipping" value="0" min="0" step="100" oninput="calculateQuote()">
                        </div>
                        <div class="form-group">
                            <label>Comisión de venta o pago (%)</label>
                            <input type="number" id="calcCommission" value="0" min="0" max="60" step="0.5" oninput="calculateQuote()">
                        </div>
                        <div class="form-group">
                            <label>Recargo por urgencia (%)</label>
                            <input type="number" id="calcRush" value="0" min="0" max="200" step="5" oninput="calculateQuote()">
                        </div>
                    </div>
                    <div class="stat-sub" id="calcSaleRulesHint"></div>
                </div>

                <div class="card">
                    <div class="card-title">📁 Plantillas de productos</div>
                    <p class="stat-sub" style="margin-bottom:0.75rem;">Guarda la configuración de un producto que vendes seguido (por ejemplo, “Llavero estándar”) y cárgala con un clic.</p>
                    <div class="form-grid">
                        <div class="form-group">
                            <label>Plantilla guardada</label>
                            <select id="calcTemplateSelect"></select>
                        </div>
                    </div>
                    <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                        <button type="button" class="btn btn-primary btn-sm" onclick="loadCalcTemplate()">📂 Cargar plantilla</button>
                        <button type="button" class="btn btn-outline btn-sm" onclick="saveCalcTemplate()">💾 Guardar cotización actual como plantilla</button>
                        <button type="button" class="btn btn-danger btn-sm" onclick="deleteCalcTemplate()">🗑️ Borrar plantilla</button>
                    </div>
                </div>
            </div>""")

    # Resultados: filas nuevas
    html = rep(html, """                        <li class="breakdown-item total">
                            <span>Costo Base Total de Producción</span>""", """                        <li class="breakdown-item" id="resShippingRow" style="display:none;">
                            <span>🚚 Envío y empaque</span>
                            <strong id="resShippingCost">$0</strong>
                        </li>
                        <li class="breakdown-item total">
                            <span>Costo Base Total de Producción</span>""")
    html = rep(html, """                        <li class="breakdown-item">
                            <span>🧾 Impuestos / IVA</span>
                            <strong id="resTaxAmount">$0</strong>
                        </li>
                    </ul>""", """                        <li class="breakdown-item">
                            <span>🧾 Impuestos / IVA</span>
                            <strong id="resTaxAmount">$0</strong>
                        </li>
                        <li class="breakdown-item" id="resCommissionRow" style="display:none;">
                            <span>💳 Comisión de venta o pago (<span id="resCommissionPct">0</span>%)</span>
                            <strong id="resCommissionCost">$0</strong>
                        </li>
                        <li class="breakdown-item" id="resPriceNotesRow" style="display:none; font-size:0.82rem; color:var(--warning);">
                            <span id="resPriceNotes"></span>
                        </li>
                    </ul>
                    <div class="tdx-health" id="resHealth">
                        <div><small>Margen real sobre el precio</small><strong id="resRealMargin">0%</strong></div>
                        <div><small>Precio mínimo para no perder</small><strong id="resBreakEven">$0</strong></div>
                        <div id="resDepositBox"><small>Abono para iniciar (<span id="resDepositPct">0</span>%)</small><strong id="resDeposit">$0</strong></div>
                    </div>""")

    # Configuración: reglas de venta
    html = rep(html, """                        <input type="number" id="cfgLowSpoolGrams" value="150" min="10" step="10" title="Te avisa cuando una bobina tenga igual o menos gramos que este valor">
                    </div>
                </div>""", """                        <input type="number" id="cfgLowSpoolGrams" value="150" min="10" step="10" title="Te avisa cuando una bobina tenga igual o menos gramos que este valor">
                    </div>
                    <div class="form-group">
                        <label>Potencia del secador de filamento (W)</label>
                        <input type="number" id="cfgDryerWatts" value="50" min="0" step="5">
                    </div>
                </div>
                <div class="card-title" style="margin-top:1rem;">Reglas de venta</div>
                <div class="form-grid">
                    <div class="form-group">
                        <label>Precio mínimo por pedido</label>
                        <input type="number" id="cfgMinOrder" value="0" min="0" step="100">
                    </div>
                    <div class="form-group">
                        <label>Comisión habitual de venta o pago (%)</label>
                        <input type="number" id="cfgCommission" value="0" min="0" max="60" step="0.5">
                    </div>
                    <div class="form-group">
                        <label>Abono para iniciar (%)</label>
                        <input type="number" id="cfgDepositPct" value="50" min="0" max="100" step="5">
                    </div>
                    <div class="form-group">
                        <label>Descuento por cantidad: desde (unidades)</label>
                        <input type="number" id="cfgVolMinQty" value="0" min="0" step="1">
                    </div>
                    <div class="form-group">
                        <label>Descuento por cantidad (%)</label>
                        <input type="number" id="cfgVolPct" value="0" min="0" max="90" step="1">
                    </div>
                </div>""")

    # Impresoras: mantenimiento por hora
    html = rep(html, """                    <div class="form-group">
                        <label>Vida Útil Estimada (Horas)</label>
                        <input type="number" id="prtLifespan" value="4000" step="500">
                    </div>
                </div>""", """                    <div class="form-group">
                        <label>Vida Útil Estimada (Horas)</label>
                        <input type="number" id="prtLifespan" value="4000" step="500">
                    </div>
                    <div class="form-group">
                        <label>Mantenimiento y repuestos por hora</label>
                        <input type="number" id="prtMaint" value="150" min="0" step="10">
                    </div>
                </div>""")
    html = rep(html, """                                <th>Depreciación / Hora</th>
                                <th>Acción</th>""", """                                <th>Depreciación / Hora</th>
                                <th>Mantenimiento / Hora</th>
                                <th>Acción</th>""")

    # ------------------------------------------------------------------ JS
    # Datos: plantillas
    core = rep(core, """            orders: Array.isArray(value.orders) ? value.orders : [],""",
               """            orders: Array.isArray(value.orders) ? value.orders : [],
            templates: Array.isArray(value.templates) ? value.templates : [],""")
    core = rep(core, """        if (settings.quoteValidityDays === undefined) settings.quoteValidityDays = 15;""",
               """        if (settings.quoteValidityDays === undefined) settings.quoteValidityDays = 15;
        [["dryerWatts", 50], ["minOrderPrice", 0], ["commissionPct", 0], ["depositPct", 50], ["volMinQty", 0], ["volPct", 0]].forEach(([k, v]) => { if (settings[k] === undefined) settings[k] = v; });""")

    # Cálculo
    core = rep(core, """        const failRate = numVal("calcFailRate");
""", """        const failRate = numVal("calcFailRate");
        const fdmPerPlate = Math.max(1, Math.round(numVal("calcFdmPerPlate", 1)) || 1);
        const setupMin = numVal("calcSetupMin");
        const dryHours = isResinPrint ? 0 : numVal("calcDryHours");
        const shipping = numVal("calcShipping");
        const commissionPct = Math.min(60, Math.max(0, numVal("calcCommission")));
        const rushPct = Math.max(0, numVal("calcRush"));
""")
    core = rep(core, """        } else {
            totalPrintHours = hoursPerJob * qty;
        }""", """        } else {
            plates = Math.ceil(qty / fdmPerPlate);
            totalPrintHours = hoursPerJob * plates;
        }
        const platesHint = document.getElementById("calcPlatesHint");
        if (platesHint) platesHint.textContent = isResinPrint
            ? `${plates} placa(s) para ${qty} unidad(es). El tiempo de impresión es por placa.`
            : (fdmPerPlate > 1 ? `${plates} impresión(es) de ${fdmPerPlate} piezas para ${qty} unidad(es). El tiempo de impresión es por cama completa.` : "El tiempo de impresión es por unidad. Si imprimes varias piezas juntas, usa “Piezas por cama”.");""")
    core = rep(core, """        const energyCost = ((Number(printer.watts) || 0) / 1000) * totalPrintHours * kwh;
        const machineCost = ((Number(printer.cost) || 0) / (Number(printer.lifespanHours) || 4000)) * totalPrintHours;""",
               """        const dryCost = ((Number(appData.settings.dryerWatts) || 0) / 1000) * dryHours * kwh;
        const energyCost = ((Number(printer.watts) || 0) / 1000) * totalPrintHours * kwh + dryCost;
        const maintCost = (Number(printer.maintPerHour) || 0) * totalPrintHours;
        const machineCost = ((Number(printer.cost) || 0) / (Number(printer.lifespanHours) || 4000)) * totalPrintHours + maintCost;""")
    core = rep(core, """        const postCost = ((postMinutes * qty) / 60) * laborRate;
        const laborCost = designCost + postCost;""", """        const postCost = ((postMinutes * qty) / 60) * laborRate;
        const setupCost = ((setupMin * Math.max(1, plates)) / 60) * laborRate;
        const laborCost = designCost + postCost + setupCost;""")
    core = rep(core, """        const baseCost = print3DBaseCost + nfcBaseCostTotal + resinBaseCostTotal;
        const rawProfit3D = print3DBaseCost * (profitMargin / 100);
        const addonsTotalCharge = nfcBaseCostTotal + nfcClientBonusTotal + resinBaseCostTotal + resinClientBonusTotal;
        let subtotal = print3DBaseCost + rawProfit3D + addonsTotalCharge;
        subtotal -= subtotal * (discountPct / 100);
        const taxAmount = subtotal * (taxPct / 100);
        const finalPrice = roundPrice(subtotal + taxAmount);
        const netProfit = subtotal - baseCost;""", """        const baseCost = print3DBaseCost + nfcBaseCostTotal + resinBaseCostTotal + shipping;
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
        const deposit = roundMoney(finalPrice * depositPct / 100);""")
    core = rep(core, """        setText("resTaxAmount", formatMoney(taxAmount));""", """        setText("resTaxAmount", formatMoney(taxAmount));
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
        ].filter(Boolean).join(" · ");""")
    core = rep(core, """            plates,
            filamentId: primary.filamentId,""", """            plates,
            commission: roundMoney(commissionAmount),
            shipping: roundMoney(shipping),
            deposit,
            filamentId: primary.filamentId,""")
    core = rep(core, """                resin: roundMoney(resinBaseCostTotal), extra: roundMoney(totalExtra)""",
               """                resin: roundMoney(resinBaseCostTotal), extra: roundMoney(totalExtra),
                maintenance: roundMoney(maintCost), setup: roundMoney(setupCost), drying: roundMoney(dryCost), shipping: roundMoney(shipping), commission: roundMoney(commissionAmount)""")
    core = rep(core, """                profitMargin, discount: discountPct, tax: taxPct,""", """                profitMargin, discount: discountPct, tax: taxPct,
                fdmPerPlate, setupMin, dryHours: numVal("calcDryHours"), shipping, commissionPct, rushPct, volDiscount: volApplied, minApplied,""")

    # Modo de impresión: campos solo FDM
    core = rep(core, """        setText("lblPrintMinutes", isResin ? "Tiempo por placa (minutos)" : "Tiempo Impresión (Minutos)");""",
               """        setText("lblPrintMinutes", isResin ? "Tiempo por placa (minutos)" : "Tiempo Impresión (Minutos)");
        document.querySelectorAll(".fdm-only-field").forEach(el => { el.style.display = isResin ? "none" : ""; });""")

    # Editar pedido -> función reutilizable para plantillas
    core = rep(core, """        setVal("calcProjectName", ord.project || "");
        setVal("calcClientName", ord.client || "");""", """        fillCalculatorFromOrder(ord);
        switchTab("calculadora");
        showToast("✏️ Pedido cargado en la calculadora para editar");
    }

    function fillCalculatorFromOrder(ord) {
        setVal("calcProjectName", ord.project || "");
        setVal("calcClientName", ord.client || "");""")
    core = rep(core, """        toggleAddonBoxes();
        switchTab("calculadora");
        showToast("✏️ Pedido cargado en la calculadora para editar");
    }""", """        setVal("calcFdmPerPlate", p.fdmPerPlate !== undefined ? p.fdmPerPlate : 1);
        setVal("calcSetupMin", p.setupMin !== undefined ? p.setupMin : 0);
        setVal("calcDryHours", p.dryHours !== undefined ? p.dryHours : 0);
        setVal("calcShipping", p.shipping !== undefined ? p.shipping : 0);
        setVal("calcCommission", p.commissionPct !== undefined ? p.commissionPct : 0);
        setVal("calcRush", p.rushPct !== undefined ? p.rushPct : 0);
        toggleAddonBoxes();
        calculateQuote();
    }""")
    core = rep(core, """        setVal("calcExtraManual", 0);
        calcOtherCostRows = [];""", """        setVal("calcExtraManual", 0);
        setVal("calcFdmPerPlate", 1);
        setVal("calcSetupMin", 5);
        setVal("calcDryHours", 0);
        setVal("calcShipping", 0);
        setVal("calcCommission", Number(appData.settings.commissionPct) || 0);
        setVal("calcRush", 0);
        calcOtherCostRows = [];""")

    # Configuración
    core = rep(core, """        setVal("cfgQuoteTerms", s.quoteTerms || "");""", """        setVal("cfgQuoteTerms", s.quoteTerms || "");
        setVal("cfgDryerWatts", s.dryerWatts !== undefined ? s.dryerWatts : 50);
        setVal("cfgMinOrder", s.minOrderPrice || 0);
        setVal("cfgCommission", s.commissionPct || 0);
        setVal("cfgDepositPct", s.depositPct !== undefined ? s.depositPct : 50);
        setVal("cfgVolMinQty", s.volMinQty || 0);
        setVal("cfgVolPct", s.volPct || 0);
        renderCalcTemplates();""")
    core = rep(core, """        s.quoteTerms = document.getElementById("cfgQuoteTerms").value.trim();""", """        s.quoteTerms = document.getElementById("cfgQuoteTerms").value.trim();
        s.dryerWatts = Math.max(0, numVal("cfgDryerWatts", 50));
        s.minOrderPrice = Math.max(0, numVal("cfgMinOrder", 0));
        const prevCommission = Number(s.commissionPct) || 0;
        s.commissionPct = Math.min(60, Math.max(0, numVal("cfgCommission", 0)));
        if (numVal("calcCommission") === prevCommission) setVal("calcCommission", s.commissionPct);
        s.depositPct = Math.min(100, Math.max(0, numVal("cfgDepositPct", 50)));
        s.volMinQty = Math.max(0, Math.round(numVal("cfgVolMinQty", 0)));
        s.volPct = Math.min(90, Math.max(0, numVal("cfgVolPct", 0)));""")
    core = rep(core, """                <td>${formatMoney((Number(p.cost) || 0) / (Number(p.lifespanHours) || 4000))} / h</td>""",
               """                <td>${formatMoney((Number(p.cost) || 0) / (Number(p.lifespanHours) || 4000))} / h</td>
                <td><input type="number" min="0" step="10" value="${Number(p.maintPerHour) || 0}" style="max-width:110px" title="Boquillas, cama, correas, FEP, pantalla… por hora de impresión" onchange="setPrinterMaint(${Number(p.id)}, this.value)"></td>""")
    core = rep(core, """            lifespanHours: numVal("prtLifespan", 4000) || 4000
        });""", """            lifespanHours: numVal("prtLifespan", 4000) || 4000,
            maintPerHour: Math.max(0, numVal("prtMaint", 0))
        });""")

    # Textos de la cotización (WhatsApp y PDF): abono y descuentos
    core = rep(core, """        lines.push(`💰 *Total a Pagar:* *${formatMoney(q.totalPrice)}*`);""", """        lines.push(`💰 *Total a Pagar:* *${formatMoney(q.totalPrice)}*`);
        if (Number(q.shipping) > 0) lines.push(`🚚 Incluye envío y empaque`);
        const depPct = Number(appData.settings.depositPct) || 0;
        if (depPct > 0 && depPct < 100) lines.push(`💵 *Abono para iniciar (${depPct}%):* ${formatMoney(q.totalPrice * depPct / 100)} · Saldo contra entrega: ${formatMoney(q.totalPrice - q.totalPrice * depPct / 100)}`);""")
    core = rep(core, """                ${Number(p.discount) > 0 ? `<div class="pq-note">Incluye un descuento especial del ${Number(p.discount)}%.</div>` : ""}""",
               """                ${Number(p.discount) > 0 ? `<div class="pq-note">Incluye un descuento especial del ${Number(p.discount)}%.</div>` : ""}
                ${Number(p.volDiscount) > 0 ? `<div class="pq-note">Incluye un descuento por cantidad del ${Number(p.volDiscount)}%.</div>` : ""}
                ${Number(q.shipping) > 0 ? `<div class="pq-note">Incluye envío y empaque.</div>` : ""}
                ${(() => { const d = Number(s.depositPct) || 0; return d > 0 && d < 100 ? `<div><span>Abono para iniciar (${d}%)</span><span>${formatMoney(total * d / 100)}</span></div><div><span>Saldo contra entrega</span><span>${formatMoney(total - total * d / 100)}</span></div>` : ""; })()}""")

    # Funciones nuevas: plantillas y mantenimiento
    core = rep(core, """    function updateAllViews() {""", """    function setPrinterMaint(id, value) {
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

    function updateAllViews() {""")

    # Traducciones
    core = rep(core, """    // Traducciones de los textos nuevos (v15)
    Object.assign(I18N_ES_EN, {""", """    Object.assign(I18N_ES_EN, {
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
    Object.assign(I18N_ES_EN, {""")
    return html, core
