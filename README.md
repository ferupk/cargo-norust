# cargo-norust

Cargo Norust adalah aplikasi sederhana yang mengimplementasikan event-driven architecture.

## Tech Stack
- **Backend:** Elysia.js
- **Runtime:** Bun (Node.js)
- **Database:** libSQL (SQLite)
- **Message Broker:** RabbitMQ

## Services and Routes

### 1. Fleet Service
Layanan yang mengurus pengelolaan kapal dan penyimpanan charter perjalanan. Terbuka pada port 3001.

- `GET /api/fleets`<br>Mengembalikan list kapal yang termasuk dalam fleet Cargo Norust.

- `GET /api/fleets/:fleetCode`<br>Mengembalikan kapal dengan kode `fleetCode`.

- `GET /api/charters`<br>Mengembalikan semua charter perjalanan yang tercatat di Cargo Norust.

- `POST /api/fleets/charter`<br>Membuat charter perjalanan berdasarkan data shipment.

- `PATCH /api/fleets/depart/:fleetCode`<br>Menangani keberangkatan kapal dengan kode `fleetCode`.

- `PATCH /api/fleets/arrive/:fleetCode`<br>Menangani kedatangan kapal dengan kode `fleetCode`.

### 2. Shipment Service
Layanan yang mengurus pengelolaan dan penyimpanan data shipment. Terbuka pada port 3002.
- `GET /api/shipments`<br>Mengembalikan semua shipment yang tercatat di Cargo Norust.

- `POST /api/shipments`<br>Membuat shipment baru dengan memilih fleet dan memeriksa kapasitas kargo.

### 3. RabbitMQ
Message Broker yang memfasilitasikan komunikasi event-based antara Fleet Service dan Shipment Service. Terbuka pada port 5672.

## Event-Driven Architecture
Dalam aplikasi Cargo Norust, Event-Driven Architecture (EDA) dimanfaatkan dalam implementasi pembaruan status shipment berdasarkan perkembangan perjalanan kapal. Endpoint `PATCH /api/fleets/depart/:fleetCode` dan `PATCH /api/fleets/arrive/:fleetCode` merupakan representasi keberangkatan dan kedatangan kapal. Saat salah satu endpoint tersebut dipanggil, Fleet Service akan mengabarkan Shipment Service mengenai shipment yang bersangkutan dengan perjalanan kapal. Shipment Service kemudian akan memperbarui status dari shipment tersebut.

Komunikasi antara Fleet Service dan Shipment Service terjadi secara asinkronus melalui message broker RabbitMQ. Fleet Service berperan sebagai publisher yang akan mengirimkan event berupa `fleet.departed` dan `fleet.arrived`. Event yang dikirim oleh Fleet Service disertakan dengan data berupa ID shipment yang berkaitan dengan perjalanan yang terjadi. Kedua event tersebut dikirimkan kepada exchange di dalam RabbitMQ bernama `norust.events`. Shipment Service berperan sebagai consumer dan akan menerima kedua event tersebut melalui queue `shipment-service.fleet-events`. Berdasarkan tipe event yang diterima dari Fleet Service, Shipment Service akan memperbarui status dari shipment yang disampaikan.