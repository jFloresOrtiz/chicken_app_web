const video = document.getElementById("video");
const canvasElement = document.getElementById("canvas");
const canvas = canvasElement.getContext("2d");
const agregarBtn = document.getElementById("agregar-btn");
const listaTablaBody = document.querySelector("#lista-tabla tbody");


let scanning = false;

// Lector ZXing
const output = document.getElementById("output");
const startButton = document.getElementById("start");

// Instancia del lector ZXing
const codeReader = new ZXing.BrowserMultiFormatReader();

startButton.addEventListener('click', async () => {
    try {
        // Detectar cámaras disponibles
        const videoInputDevices = await codeReader.listVideoInputDevices();
        if (videoInputDevices.length === 0) {
            output.textContent = "❌ No se encontró ninguna cámara";
            return;
        }

        // Elegimos la cámara trasera si existe
        const selectedDeviceId = videoInputDevices[0].deviceId;

        // Escanear desde el video
        codeReader.decodeFromVideoDevice(selectedDeviceId, "video", (result, err) => {
            if (result) {
                output.textContent = "✅ Código detectado: " + result.text;
                console.log("Código detectado:", result.text);

                codeReader.reset();

                consultarInventario2(result.text);
            }
            if (err && !(err instanceof ZXing.NotFoundException)) {
                console.error(err);
            }
        });

    } catch (err) {
        output.textContent = "❌ Error al iniciar la cámara: " + err.message;
    }
});

async function consultarInventario2(codigo) {
    const output = document.getElementById("output");
    output.textContent = "⏳ Consultando producto...";

    try {
        const response = await fetch(`https://chicken-app-wxx3.onrender.com/api/inventario?codigo=${codigo}`);
        if (!response.ok) {
            throw new Error("Producto no encontrado");
        }
        const producto = await response.json();

        document.getElementById("prod-codigo").textContent = producto.data.codigo;
        document.getElementById("prod-descripcion").textContent = producto.data.descripcion;
        document.getElementById("prod-unidad").textContent = producto.data.unidad;

        output.textContent = "✅ Producto cargado: " + producto.data.descripcion;

    } catch (err) {
        output.textContent = "❌ Error al consultar el producto: " + err.message;
        console.error(err);
    }
}
agregarBtn.addEventListener("click", () => {
    // Tomamos los valores actuales del div de producto
    const codigo = document.getElementById("prod-codigo").textContent;
    const descripcion = document.getElementById("prod-descripcion").textContent;
    const unidad = document.getElementById("prod-unidad").textContent;
    const cantidad = parseFloat(document.getElementById("prod-cantidad").value) || 1;
    const precio = parseFloat(document.getElementById("prod-precio").value) || 0;
    const total = (cantidad * precio).toFixed(2);

    if (!codigo) {
        alert("No hay producto para agregar.");
        return;
    }

    // Crear fila de la tabla
    const row = document.createElement("tr");
    row.innerHTML = `
        <td>${codigo}</td>
        <td>${descripcion}</td>
        <td>${unidad}</td>
        <td>${cantidad}</td>
        <td>${precio.toFixed(2)}</td>
        <td>${total}</td>
    `;

    // Agregar la fila al tbody
    listaTablaBody.appendChild(row);

    // Opcional: limpiar los campos de cantidad y precio
    document.getElementById("prod-cantidad").value = 1;
    document.getElementById("prod-precio").value = "0.00";
});

function scanFrame() {
    if (!scanning) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvasElement.height = video.videoHeight;
        canvasElement.width = video.videoWidth;
        canvas.drawImage(video, 0, 0, canvasElement.width, canvasElement.height);

        const luminances = new Uint8ClampedArray(canvasElement.width * canvasElement.height);
        const imageData = canvas.getImageData(0, 0, canvasElement.width, canvasElement.height);

        // Copiamos los valores de gris
        for (let i = 0; i < imageData.data.length / 4; i++) {
            luminances[i] = (imageData.data[i * 4] + imageData.data[i * 4 + 1] + imageData.data[i * 4 + 2]) / 3;
        }

        try {
            const result = codeReader.decodeFromImageData(new ZXing.LuminanceSource(luminances, canvasElement.width, canvasElement.height));
            if (result) {
                scanning = false;
                const codigo = result.text;
                output.textContent = "✅ Código detectado: " + codigo;

                // Detener la cámara
                video.srcObject.getTracks().forEach(track => track.stop());

                // Llamada a tu función
                consultarInventario2(codigo);
                return;
            }
        } catch (e) {
            // No se encontró código, seguir escaneando
        }
    }
    requestAnimationFrame(scanFrame);
}
