# Forma Audio

A six-product speaker store built with Java 21, Spring Boot, Spring JDBC, H2 and vanilla JavaScript. Search by feature, sort by price, save speakers and place a simulated order in INR.

## Run locally

Install JDK 21 and Maven 3.9+. From the folder containing pom.xml run

```sh
mvn clean verify
java -jar target/forma-1.0.0.jar
```

Open http://127.0.0.1:8080 and try adding two Cube Minis. Checkout with demo@example.com and 123 Demo Street. The subtotal should be ₹9,998. Reload and check Orders.

## Design

- Maven bundles dist as Spring static resources and replaces config.js with the server configuration. Serving dist separately runs a browser-only simulation.
- GET /products.json supplies the catalog. Keep IDs zero-based and sequential. GET /api/stock returns remaining units by ID.
- POST /api/orders accepts quantities by ID. A successful response contains a UUID and a total in whole rupees. Invalid requests return 400 and insufficient stock returns 409.
- A transaction reserves stock in ID order with conditional SQL updates, records unit prices from the catalog and saves the order. A failed reservation rolls back all lines. Each item starts with 25 units, with up to 10 allowed per order.
- H2 stores orders and inventory under data/ across restarts. Cart, wishlist and visible receipt history are specific to the browser. The static demo also keeps inventory in browser storage.

```sh
curl -i http://127.0.0.1:8080/api/orders -H 'Content-Type: application/json' \
  -d '{"email":"demo@example.com","address":"123 Demo Street","items":{"1":2}}'
```

## Testing and scope

Run mvn test for MockMvc integration tests against in-memory H2. GitHub Actions runs verify on pushes and pull requests. To publish the source, create an empty repository and run the following in the extracted folder after replacing YOUR_USERNAME.

```sh
git init -b main
git add .
git commit -m "Build Forma Audio storefront and transactional checkout"
git remote add origin https://github.com/YOUR_USERNAME/forma-audio.git
git push -u origin main
```

Use fictional information only. This local portfolio demo stores delivery data in H2 and has no authentication, payment processor, admin console or fulfillment integration. Before accepting real orders add access controls, payment verification, request idempotency and a personal data retention policy.
