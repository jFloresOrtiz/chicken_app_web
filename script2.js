const video = document.getElementById('video');
const canvasElement = document.getElementById('canvas');
const canvas = canvasElement.getContext('2d');
const output = document.getElementById('output');
const startButton = document.getElementById('start');
let scanning = false;

startButton.addEventListener('click', async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" }
    });
    video.srcObject = stream;
    video.setAttribute("playsinline", true);
    scanning = true;
    scanFrame();
  } catch (err) {
    output.textContent = "❌ No se pudo acceder a la cámara: " + err.message;
  }
});

function scanFrame() {
  if (!scanning) return;
  if (video.readyState === video.HAVE_ENOUGH_DATA) {
    canvasElement.height = video.videoHeight;
    canvasElement.width = video.videoWidth;
    canvas.drawImage(video, 0, 0, canvasElement.width, canvasElement.height);

    const imageData = canvas.getImageData(0, 0, canvasElement.width, canvasElement.height);
    const code = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: "dontInvert"
    });

    if (code) {
      scanning = false;
        const codigo = code.data;
      output.textContent = "✅ Código detectado: " + codigo;
      video.srcObject.getTracks().forEach(track => track.stop());
      consultarInventario(codigo);
    }
  }
  requestAnimationFrame(scanFrame);
}
const productoDetalle = document.getElementById('producto-detalle');
const prodCodigo = document.getElementById('prod-codigo');
const prodDescripcion = document.getElementById('prod-descripcion');
const prodUnidad = document.getElementById('prod-unidad');
const prodCantidad = document.getElementById('prod-cantidad');
const prodPrecio = document.getElementById('prod-precio');
const agregarBtn = document.getElementById('agregar-btn');
const listaTabla = document.querySelector('#lista-tabla tbody');


async function consultarInventario(codigo) {
    try {
        const url = `https://chicken-app-wxx3.onrender.com/api/inventario?codigo=${encodeURIComponent(codigo)}`;
        output.textContent += "\n🔍 Consultando inventario...";

        const response = await fetch(url);
        if (!response.ok) throw new Error(`Error ${response.status}: ${response.statusText}`);

        const json = await response.json();
        console.log("📦 Inventario recibido:", json);

        const data = json.data;

        // Mostrar en pantalla
        prodCodigo.textContent = data.codigo;
        prodDescripcion.textContent = data.descripcion.trim();
        prodUnidad.textContent = data.unidad.trim();
        prodCantidad.value = 1;
        prodPrecio.value = 0.00;

    } catch (error) {
        output.textContent += `\n❌ Error al consultar la API: ${error.message}`;
    }
}

// Agregar producto a lista en memoria
agregarBtn.addEventListener('click', () => {
    const producto = {
        codigo: prodCodigo.textContent,
        descripcion: prodDescripcion.textContent,
        unidad: prodUnidad.textContent,
        cantidad: Number(prodCantidad.value),
        precio: Number(prodPrecio.value),
        total: Number(prodCantidad.value) * Number(prodPrecio.value)
    };

    listaMemoria.push(producto);

    // Actualizar tabla en pantalla
    listaTabla.innerHTML = ''; // limpiar
    listaMemoria.forEach(p => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${p.codigo}</td>
            <td>${p.descripcion}</td>
            <td>${p.unidad}</td>
            <td>${p.cantidad}</td>
            <td>${p.precio.toFixed(2)}</td>
            <td>${p.total.toFixed(2)}</td>
        `;
        listaTabla.appendChild(row);
    });
});
