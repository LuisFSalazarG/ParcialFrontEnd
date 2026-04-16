// Variable global para guardar temporalmente el elemento que se está arrastrando
let elementoArrastrado = null;

// Lista de recursos del inventario con su id, nombre y tipo
const recursosIniciales = [
    { id: 'r1', nombre: 'Computador #1', tipo: 'PC de escritorio' },
    { id: 'r2', nombre: 'Computador #2', tipo: 'PC de escritorio' },
    { id: 'r3', nombre: 'Laptop Dell', tipo: 'Portátil' },
    { id: 'r4', nombre: 'Laptop HP', tipo: 'Portátil' },
    { id: 'r5', nombre: 'Proyector Sala A', tipo: 'Proyector' },
    { id: 'r6', nombre: 'Tablet Samsung', tipo: 'Tablet' },
    { id: 'r7', nombre: 'Router WiFi', tipo: 'Red' },
    { id: 'r8', nombre: 'Impresora Laser', tipo: 'Impresora' },
];

// Cuando la página carga completamente, se inicializan los recursos y se pide la ubicación
window.addEventListener('load', () => {
    cargarRecursos();
    obtenerUbicacion();
});


// Función para obtener la ubicación geográfica del usuario con la API de geolocalización del navegador
function obtenerUbicacion() {
    if (navigator.geolocation) {
        // Si el navegador soporta geolocalización, pedimos la posición actual
        navigator.geolocation.getCurrentPosition((pos) => {
            // Redondeamos a 4 decimales para que no se vea tan largo
            let lat = pos.coords.latitude.toFixed(4);
            let lon = pos.coords.longitude.toFixed(4);

            // Mostramos las coordenadas en el elemento del header
            document.getElementById('ubicacion-info').innerHTML =
                'Ubicación: ' + lat + ' | ' + lon;

            // Actualizamos el iframe del mapa de Google con las coordenadas reales del usuario
            document.querySelector('#mapa-contenedor iframe').src =
                `https://www.google.com/maps?q=${lat},${lon}&z=16&output=embed`;

        }, () => {
            // Si el usuario niega el permiso o hay un error, mostramos un mensaje alternativo
            document.getElementById('ubicacion-info').textContent =
                'Ubicación no disponible';
        });
    }
}


// Carga los recursos en las zonas correctas según lo que haya guardado en localStorage
function cargarRecursos() {
    // Recuperamos el estado guardado anteriormente, si no hay nada usamos un objeto vacío
    let estadoGuardado = JSON.parse(localStorage.getItem('recursos_estado') || '{}');

    recursosIniciales.forEach(recurso => {
        // Revisamos si el recurso estaba "en-uso" para saber en qué zona ponerlo
        let zona = estadoGuardado[recurso.id] === 'en-uso' ? 'zona-en-uso' : 'zona-disponible';
        let card = crearCard(recurso);
        document.getElementById(zona).appendChild(card);
    });

    // Actualizamos el gráfico del canvas después de cargar todo
    actualizarCanvas();
}

// Crea el elemento HTML (card) para cada recurso con su ícono e información
function crearCard(recurso) {
    let card = document.createElement('div');
    card.classList.add('card-recurso');
    card.draggable = true; // Hacemos que el elemento sea arrastrable
    card.dataset.id = recurso.id; // Guardamos el id en el dataset para identificarlo después

    // Estructura interna de la card: ícono + nombre y tipo
    card.innerHTML = `
        <div class="icono">${obtenerIcono(recurso.tipo)}</div>
        <div class="info">
            <p>${recurso.nombre}</p>
            <span>${recurso.tipo}</span>
        </div>
    `;

    // Evento que se dispara cuando el usuario empieza a arrastrar la card
    card.addEventListener('dragstart', () => {
        elementoArrastrado = card; // Guardamos referencia al elemento arrastrado
        setTimeout(() => card.classList.add('dragging'), 0); // El setTimeout evita un bug visual al inicio del drag
    });

    // Cuando se suelta el elemento, limpiamos el estado y guardamos
    card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        elementoArrastrado = null;
        guardarEstado();     // Persistimos el nuevo estado en localStorage
        actualizarCanvas();  // Actualizamos el gráfico
    });

    return card;
}


// Retorna el emoji correspondiente al tipo de recurso para hacerlo más visual
function obtenerIcono(tipo) {
    switch (tipo) {
        case 'Portátil': return '💻';
        case 'PC de escritorio': return '🖥️';
        case 'Proyector': return '📽️';
        case 'Tablet': return '📱';
        case 'Red': return '📡';
        case 'Impresora': return '🖨️';
        default: return '🔧'; // Ícono genérico para cualquier tipo no contemplado
    }
}


// Permite que se pueda soltar un elemento sobre la zona (necesario para que funcione el drop)
function allowDrop(e) {
    e.preventDefault(); // Sin esto el navegador no permite el drop por defecto
    e.currentTarget.classList.add('activa'); // Resaltamos visualmente la zona
}

// Se ejecuta cuando el usuario suelta la card sobre una zona
function drop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('activa'); // Quitamos el resaltado de la zona

    // Si hay un elemento siendo arrastrado, lo movemos a esta zona
    if (elementoArrastrado) {
        e.currentTarget.appendChild(elementoArrastrado);
        guardarEstado();
        actualizarCanvas();
    }
}

// Recorre todas las cards y guarda en localStorage en qué zona quedó cada recurso
function guardarEstado() {
    let estado = {};

    // Los que están en "disponible" se marcan como tal
    document.querySelectorAll('#zona-disponible .card-recurso').forEach(card => {
        estado[card.dataset.id] = 'disponible';
    });

    // Los que están en "en-uso" se marcan de forma diferente
    document.querySelectorAll('#zona-en-uso .card-recurso').forEach(card => {
        estado[card.dataset.id] = 'en-uso';
    });

    // Guardamos el objeto como string JSON en localStorage
    localStorage.setItem('recursos_estado', JSON.stringify(estado));
}

// Dibuja en el canvas una representación visual de cuántos recursos están en uso
function actualizarCanvas() {
    let enUso = document.querySelectorAll('#zona-en-uso .card-recurso').length;
    let total = recursosIniciales.length;

    let canvas = document.getElementById('grafico');
    let ctx = canvas.getContext('2d'); // Obtenemos el contexto 2D para dibujar

    // Limpiamos el canvas antes de redibujar para que no se acumulen elementos
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Fondo del canvas
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Parámetros para posicionar los círculos
    let radio = 20;
    let xInicio = 30;
    let y = 55;
    let espaciado = 48;

    // Dibujamos un círculo por cada recurso total
    for (let i = 0; i < total; i++) {
        let x = xInicio + i * espaciado;

        ctx.beginPath();
        ctx.arc(x, y, radio, 0, 2 * Math.PI);

        // Los primeros círculos (los que están en uso) se pintan de azul
        if (i < enUso) {
            ctx.fillStyle = '#0d6efd';
        } else {
            // Los disponibles se pintan de gris
            ctx.fillStyle = '#ced4da';
        }

        ctx.fill();
        ctx.strokeStyle = 'white'; // Borde blanco para separar visualmente los círculos
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    // Texto debajo de los círculos indicando cuántos recursos están en uso
    ctx.font = '13px Arial';
    ctx.fillStyle = '#333';
    ctx.textAlign = 'center';
    ctx.fillText(enUso + ' de ' + total + ' recursos en uso', canvas.width / 2, 120);
}

// Una vez el DOM esté listo, asignamos los eventos a las zonas de drop
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.zona-drop').forEach(zona => {
        zona.addEventListener('dragleave', () => zona.classList.remove('activa')); // Quitamos resaltado si el elemento sale de la zona
        zona.addEventListener('dragover', allowDrop);
        zona.addEventListener('drop', drop);
    });
});