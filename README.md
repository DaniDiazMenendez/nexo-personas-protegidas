# Nexo — demo interactiva

Web estática en español, sin nombre de cliente ni datos reales. No requiere instalación, backend, credenciales o servicios de Azure.

## Vista previa

Abrir `index.html` en el Browser integrado de Code. Todos los recursos son locales y usan rutas relativas, compatibles con un subdirectorio de GitHub Pages.

## Contenido

- Oportunidad de negocio con cifras explícitamente ilustrativas.
- Recorrido reproducible y navegable para remuneraciones y desempeño.
- Pausa obligatoria para validación de Personas antes de persistir.
- Original ficticio a la vista y descargable como PDF, junto a un campo editable. La confirmación requiere una comparación explícita; el valor corregido se conserva al guardar y consultar.
- Escenarios de baja confianza y servicio de extracción no disponible.
- Arquitectura Azure con componentes seleccionables y conexiones activas.
- Vistas de Personas, jefatura y TI; circuito simulado de acceso excepcional.
- Separación visual de responsabilidades entre TI, Personas y el backend autorizado.
- Registro de auditoría sin contenido sensible y vencimiento automático: 30 minutos simulados transcurren en 30 segundos reales. Funciona también al cambiar de pestaña; el vencimiento se calcula por tiempo, no por cantidad de ticks.
- Diseño responsive y soporte de movimiento reducido.

## Verificación

Con Node disponible: `node --test simulation.test.cjs`.
Comprobación de sintaxis: `node --check app.js` y `node --check simulation.js`.

## GitHub Pages

Archivos de publicación: `index.html`, `styles.css`, `app.js`, `simulation.js` y `.nojekyll`. No hay paso de compilación.

Configuración prevista del repositorio: Settings → Pages → Deploy from a branch → rama principal, carpeta `/ (root)`. La URL será `https://<cuenta>.github.io/<repositorio>/`.

La creación del repositorio y la publicación requieren acceso autenticado a GitHub. Tener los archivos preparados no significa que el sitio esté publicado.

## Límites de la propuesta

Todo sucede en el navegador y se reinicia al recargar. Los documentos, roles, aprobaciones, extracción, permisos, claves, cifrado y servicios son ficticios. El PDF se genera localmente, sin servicios externos. No hay carga de originales reales, autenticación, credenciales temporales reales ni seguridad productiva. La cuenta regresiva solo revoca el estado de la simulación, no un permiso de Azure. Reiniciar el ejemplo de excepciones limpia su auditoría.

La BD dedicada no basta para excluir administradores. TDE protege almacenamiento, no consultas autorizadas. Always Encrypted requiere un cliente/driver compatible y claves fuera del motor SQL, y limita consultas sobre columnas cifradas. La API autorizada que puede descifrar pertenece a la frontera de confianza: separar también permisos sobre código, identidades y claves.

Document Intelligence recibe contenido autorizado legible antes del cifrado por columna; no interpreta columnas cifradas sin un flujo autorizado. Revisar regiones, conectividad privada, retención, recuperación y custodia de claves antes de implementar.

Las luces indican participación lógica, no encendido/apagado de recursos. El perímetro privado es conceptual: requiere integración de red, DNS, endpoints privados y restricciones de acceso público reales.

El cálculo de 260 horas/mes usa 1.200 documentos y una reducción hipotética de 18 a 5 minutos. No representa una medición ni un ahorro garantizado.
