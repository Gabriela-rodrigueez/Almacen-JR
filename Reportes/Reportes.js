const API_URL = '../Gestión de Productos/api_productos.php';

let historialCache = [];
let rendimientoCache = [];
let rotacionCache = [];
let preciosViejosCache = [];
let tabActiva = 'historial';

document.addEventListener('DOMContentLoaded', () => {
    cargarTendenciaMensual();
    cargarMasVendidos();
    cargarHistorialVentas();
    cargarRendimientoProductos();
    cargarBajaRotacion();
    cargarPreciosDesactualizados();
    cargarFiltroCategorias();

    document.getElementById('filtro-fecha-inicio').addEventListener('change', cargarHistorialVentas);
    document.getElementById('filtro-fecha-fin').addEventListener('change', cargarHistorialVentas);
    document.getElementById('filtro-tipo-producto').addEventListener('change', cargarHistorialVentas);

    document.getElementById('btn-limpiar-filtros').addEventListener('click', () => {
        document.getElementById('filtro-fecha-inicio').value = '';
        document.getElementById('filtro-fecha-fin').value = '';
        document.getElementById('filtro-tipo-producto').value = '0';
        cargarHistorialVentas();
    });

    // Cambio de pestañas
    document.querySelectorAll('.btn-tab-reporte').forEach(btn => {
        btn.addEventListener('click', () => {
            tabActiva = btn.dataset.tab;
            document.querySelectorAll('.btn-tab-reporte').forEach(b => {
                b.className = b.dataset.tab === tabActiva
                    ? 'btn-tab-reporte cursor-pointer px-4 py-2 rounded-lg text-sm font-bold bg-[#1172d4] text-white'
                    : 'btn-tab-reporte cursor-pointer px-4 py-2 rounded-lg text-sm font-bold bg-gray-100 text-gray-600 hover:bg-gray-200';
            });
            document.querySelectorAll('.panel-reporte').forEach(p => p.classList.add('hidden'));
            document.getElementById(`panel-${tabActiva}`).classList.remove('hidden');
        });
    });

    // Exportar CSV
    document.getElementById('btn-exportar-csv').addEventListener('click', exportarReporteCSV);

    // Modal de ajuste por inflación
    const modalInflacion = document.getElementById('modal-inflacion');
    document.getElementById('btn-abrir-inflacion').addEventListener('click', () => {
        modalInflacion.classList.remove('hidden');
        modalInflacion.classList.add('flex');
    });
    document.getElementById('btn-cancelar-inflacion').addEventListener('click', () => {
        modalInflacion.classList.add('hidden');
        modalInflacion.classList.remove('flex');
    });

    document.getElementById('form-inflacion').addEventListener('submit', async (e) => {
        e.preventDefault();
        const porcentaje = parseFloat(document.getElementById('input-porcentaje-inflacion').value);
        const motivo = document.getElementById('input-motivo-inflacion').value.trim();

        const confirmado = await confirmarAccion(
            `¿Confirmás aumentar un ${porcentaje}% el precio de venta de TODOS los productos?`,
            'Aplicar'
        );
        if (!confirmado) return;

        try {
            const res = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    accion: 'actualizar_precios_inflacion',
                    porcentaje: porcentaje,
                    motivo: motivo
                })
            });
            const datos = await res.json();
            if (datos.success) {
                mostrarNotificacion(datos.data.mensaje || 'Precios actualizados correctamente.', 'success');
                modalInflacion.classList.add('hidden');
                modalInflacion.classList.remove('flex');
                document.getElementById('input-porcentaje-inflacion').value = '';
                cargarPreciosDesactualizados();
                cargarRendimientoProductos();
            } else {
                mostrarNotificacion('Error: ' + datos.error, 'error');
            }
        } catch (err) {
            mostrarNotificacion('Error de conexión con el servidor.', 'error');
        }
    });
});

// 1. Gráfico de Tendencia Mensual
async function cargarTendenciaMensual() {
    try {
        const response = await fetch(`${API_URL}?accion=reporte_tendencia_mensual`);
        const { success, data, error } = await response.json();

        if (success) {
            document.getElementById('kpi-facturacion').textContent = data.totalFormateado;
            document.getElementById('tendencia-aumento').textContent = data.porcentajeFormateado;
            
            const contenedor = document.getElementById('chart-tendencia-mensual');
            if (!data.datosGrafico || data.datosGrafico.length === 0) {
                contenedor.innerHTML = '<div class="h-[200px] flex items-center justify-center text-sm text-gray-400">Sin ventas registradas en los últimos 6 meses</div>';
                return;
            }

            const meses = data.datosGrafico.map(d => `${d.mes.toString().padStart(2, '0')}/${d.anio}`);
            const totales = data.datosGrafico.map(d => parseFloat(d.total));
            
            const optionsTendencia = {
                chart: {
                    type: 'area',
                    height: 220,
                    toolbar: { show: false },
                    zoom: { enabled: false }
                },
                series: [{ name: 'Facturación', data: totales }],
                xaxis: {
                    categories: meses,
                    labels: { style: { fontSize: '11px', colors: '#617589' } }
                },
                yaxis: {
                    labels: {
                        style: { fontSize: '11px', colors: '#617589' },
                        formatter: (val) => '$' + Math.round(val).toLocaleString('es-AR')
                    }
                },
                colors: ['#1172d4'],
                stroke: { curve: 'smooth', width: 3 },
                dataLabels: { enabled: false },
                markers: { size: 4 },
                fill: {
                    type: 'gradient',
                    gradient: { shadeIntensity: 1, opacityFrom: 0.45, opacityTo: 0.05, stops: [0, 100] }
                },
                tooltip: {
                    y: { formatter: (val) => '$' + Number(val).toLocaleString('es-AR') }
                }
            };
            
            contenedor.innerHTML = '';
            new ApexCharts(contenedor, optionsTendencia).render();
        } else {
            console.error('Error al cargar tendencia:', error);
        }
    } catch (err) {
        console.error('Error de conexión:', err);
    }
}

// 2. Gráfico de Productos Más Vendidos
async function cargarMasVendidos() {
    try {
        const response = await fetch(`${API_URL}?accion=reporte_mas_vendidos`);
        const { success, data, error } = await response.json();

        if (success) {
            document.getElementById('kpi-unidades-mes').textContent = data.totalFormateado;
            document.getElementById('mas-vendidos-aumento').textContent = data.porcentajeFormateado;
            
            const contenedor = document.getElementById('chart-mas-vendidos');
            if (!data.datosGrafico || data.datosGrafico.length === 0) {
                contenedor.innerHTML = '<div class="h-[200px] flex items-center justify-center text-sm text-gray-400">Aún no hay ventas registradas este mes</div>';
                return;
            }

            const productos = data.datosGrafico.map(d => d.Nombre);
            const unidades = data.datosGrafico.map(d => parseFloat(d.unidades));
            
            const optionsMasVendidos = {
                chart: {
                    type: 'bar',
                    height: 220,
                    toolbar: { show: false }
                },
                series: [{ name: 'Unidades', data: unidades }],
                plotOptions: {
                    bar: {
                        horizontal: true,
                        borderRadius: 4,
                        barHeight: '55%'
                    }
                },
                colors: ['#16a34a'],
                xaxis: {
                    categories: productos,
                    labels: { style: { fontSize: '11px', colors: '#617589' } }
                },
                yaxis: {
                    labels: { style: { fontSize: '11px', colors: '#111418' } }
                },
                dataLabels: { enabled: true }
            };
            
            contenedor.innerHTML = '';
            new ApexCharts(contenedor, optionsMasVendidos).render();
        } else {
            console.error('Error al cargar más vendidos:', error);
        }
    } catch (err) {
        console.error('Error de conexión:', err);
    }
}

// 3. Historial de Ventas Filtrable
async function cargarHistorialVentas() {
    try {
        const fechaInicio = document.getElementById('filtro-fecha-inicio').value;
        const fechaFin = document.getElementById('filtro-fecha-fin').value;
        const idCategoria = document.getElementById('filtro-tipo-producto').value;

        const url = `${API_URL}?accion=reporte_historial_ventas&fecha_inicio=${fechaInicio}&fecha_fin=${fechaFin}&id_categoria=${idCategoria}`;
        const response = await fetch(url);
        const { success, data, error } = await response.json();

        if (success) {
            historialCache = data;
            const tbody = document.getElementById('tabla-historial-body');
            tbody.innerHTML = '';

            if (data.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5" class="py-8 px-4 text-center text-gray-500">No hay ventas registradas para los filtros seleccionados.</td></tr>';
                return;
            }

            data.forEach(venta => {
                tbody.innerHTML += `
                    <tr class="hover:bg-gray-50/80 transition-colors">
                        <td class="px-4 py-3.5 text-[#617589] whitespace-nowrap">${venta.Fecha}</td>
                        <td class="px-4 py-3.5 font-medium text-[#111418]">${venta.Producto}</td>
                        <td class="px-4 py-3.5 text-[#617589] whitespace-nowrap">${parseFloat(venta.CantidadVendida)}</td>
                        <td class="px-4 py-3.5 font-semibold text-[#111418] whitespace-nowrap">${venta.Ingresos}</td>
                        <td class="px-4 py-3.5 text-[#617589] whitespace-nowrap">${venta.Descuento}</td>
                    </tr>
                `;
            });
        } else {
            console.error('Error al cargar historial:', error);
        }
    } catch (err) {
        console.error('Error de conexión:', err);
    }
}

// 4. Rendimiento por Producto
async function cargarRendimientoProductos() {
    try {
        const response = await fetch(`${API_URL}?accion=reporte_rendimiento_producto`);
        const { success, data, error } = await response.json();

        if (success) {
            rendimientoCache = data;
            const tbody = document.getElementById('tabla-rendimiento-body');
            tbody.innerHTML = '';

            if (data.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5" class="py-8 px-4 text-center text-gray-500">No hay datos de rendimiento disponibles.</td></tr>';
                return;
            }

            data.forEach(prod => {
                tbody.innerHTML += `
                    <tr class="hover:bg-gray-50/80 transition-colors">
                        <td class="px-4 py-3.5 font-medium text-[#111418]">${prod.Producto}</td>
                        <td class="px-4 py-3.5 font-semibold text-[#111418] whitespace-nowrap">${prod.VentasTotales}</td>
                        <td class="px-4 py-3.5 text-[#617589] whitespace-nowrap">${parseFloat(prod.UnidadesVendidas)}</td>
                        <td class="px-4 py-3.5 text-[#617589] whitespace-nowrap">${prod.PrecioPromedio}</td>
                        <td class="px-4 py-3.5 text-[#617589] whitespace-nowrap">${parseFloat(prod.NivelStock)}</td>
                    </tr>
                `;
            });
        } else {
            console.error('Error al cargar rendimiento:', error);
        }
    } catch (err) {
        console.error('Error de conexión:', err);
    }
}

// 5. Productos de Baja Rotación (+6 meses sin ventas)
async function cargarBajaRotacion() {
    try {
        const response = await fetch(`${API_URL}?accion=reporte_baja_rotacion`);
        const { success, data } = await response.json();
        if (success) {
            rotacionCache = data;
            document.getElementById('kpi-baja-rotacion').textContent = data.length;
            document.getElementById('badge-rotacion').textContent = data.length;

            const tbody = document.getElementById('tabla-rotacion-body');
            tbody.innerHTML = '';
            if (data.length === 0) {
                tbody.innerHTML = '<tr><td colspan="3" class="py-8 px-4 text-center text-gray-500">¡Excelente! Todos tus productos tuvieron ventas en los últimos 6 meses.</td></tr>';
                return;
            }

            data.forEach(item => {
                tbody.innerHTML += `
                    <tr class="hover:bg-gray-50/80">
                        <td class="px-4 py-3.5 font-medium text-[#111418]">${item.Nombre}</td>
                        <td class="px-4 py-3.5 font-bold text-amber-700 whitespace-nowrap">${parseFloat(item.Stock_Actual)} unid.</td>
                        <td class="px-4 py-3.5 text-xs text-gray-600">Sin ventas registradas en los últimos 6 meses</td>
                    </tr>
                `;
            });
        }
    } catch (err) {
        console.error('Error baja rotación:', err);
    }
}

// 6. Precios Desactualizados (+6 meses sin cambios)
async function cargarPreciosDesactualizados() {
    try {
        const response = await fetch(`${API_URL}?accion=reporte_precios_desactualizados`);
        const { success, data } = await response.json();
        if (success) {
            preciosViejosCache = data;
            document.getElementById('kpi-precios-viejos').textContent = data.length;
            document.getElementById('badge-precios').textContent = data.length;

            const tbody = document.getElementById('tabla-precios-body');
            tbody.innerHTML = '';
            if (data.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4" class="py-8 px-4 text-center text-gray-500">Todos los precios están actualizados.</td></tr>';
                return;
            }

            data.forEach(item => {
                const fechaTexto = item.UltimoCambio ? item.UltimoCambio.split(' ')[0] : 'Nunca actualizado';
                tbody.innerHTML += `
                    <tr class="hover:bg-gray-50/80">
                        <td class="px-4 py-3.5 font-medium text-[#111418]">${item.Nombre}</td>
                        <td class="px-4 py-3.5 font-semibold text-[#111418] whitespace-nowrap">$ ${parseFloat(item.Precio_Venta).toLocaleString('es-AR')}</td>
                        <td class="px-4 py-3.5 text-gray-500 whitespace-nowrap">${fechaTexto}</td>
                        <td class="px-4 py-3.5 text-right whitespace-nowrap">
                            <a href="../Gestión de Productos/Productos.html?editar_id=${item.id_Producto}" class="text-blue-600 font-bold hover:underline">Actualizar precio</a>
                        </td>
                    </tr>
                `;
            });
        }
    } catch (err) {
        console.error('Error precios desactualizados:', err);
    }
}

// 7. Categorías del filtro
async function cargarFiltroCategorias() {
    try {
        const response = await fetch(`${API_URL}?accion=listar_categorias`);
        const { success, data } = await response.json();
        if (success) {
            const select = document.getElementById('filtro-tipo-producto');
            select.innerHTML = '<option value="0">Todas las Categorías</option>';
            data.forEach(categoria => {
                const option = document.createElement('option');
                option.value = categoria.id_Categoria;
                option.textContent = categoria.Nombre;
                select.appendChild(option);
            });
        }
    } catch (err) {
        console.error('Error al cargar categorías:', err);
    }
}

// 8. Exportar la tabla activa a CSV compatible con Excel
function exportarReporteCSV() {
    let filas = [];
    let nombreArchivo = 'reporte_almacen.csv';

    if (tabActiva === 'historial') {
        nombreArchivo = 'historial_ventas.csv';
        filas.push(['Fecha', 'Producto', 'Cantidad Vendida', 'Ingresos', 'Descuento']);
        historialCache.forEach(r => filas.push([r.Fecha, r.Producto, r.CantidadVendida, r.Ingresos, r.Descuento]));
    } else if (tabActiva === 'rendimiento') {
        nombreArchivo = 'rendimiento_productos.csv';
        filas.push(['Producto', 'Ventas Totales', 'Unidades Vendidas', 'Precio Promedio', 'Nivel de Stock']);
        rendimientoCache.forEach(r => filas.push([r.Producto, r.VentasTotales, r.UnidadesVendidas, r.PrecioPromedio, r.NivelStock]));
    } else if (tabActiva === 'rotacion') {
        nombreArchivo = 'productos_baja_rotacion.csv';
        filas.push(['Producto', 'Stock Inmovilizado']);
        rotacionCache.forEach(r => filas.push([r.Nombre, r.Stock_Actual]));
    } else if (tabActiva === 'precios') {
        nombreArchivo = 'precios_desactualizados.csv';
        filas.push(['Producto', 'Precio Venta Actual', 'Ultima Actualizacion']);
        preciosViejosCache.forEach(r => filas.push([r.Nombre, r.Precio_Venta, r.UltimoCambio || 'Nunca']));
    }

    if (filas.length <= 1) {
        mostrarNotificacion('No hay datos en esta pestaña para exportar.', 'error');
        return;
    }

    const csvContent = '\uFEFF' + filas.map(e => e.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', nombreArchivo);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
