package store;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.io.IOException;
import java.util.*;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@SpringBootApplication
@RestController
@RequestMapping("/api")
public class Store {
    public static void main(String[] args) {
        SpringApplication.run(Store.class, args);
    }

    record Product(int id, String name, String type, String color, int price, String spec) {}
    record Checkout(@NotBlank @Email @Size(max=254) String email,
                    @NotBlank @Size(min=8,max=500) String address,
                    @NotEmpty @Size(max=6) Map<Integer,@NotNull @Min(1) @Max(10) Integer> items) {}
    record Receipt(UUID id, int total) {}

    private final JdbcTemplate db;
    private final Map<Integer,Product> products = new TreeMap<>();

    public Store(JdbcTemplate db, ObjectMapper mapper) throws IOException {
        this.db = db;
        try (var json = new ClassPathResource("static/products.json").getInputStream()) {
            for (Product p : mapper.readValue(json, Product[].class)) {
                products.put(p.id(), p);
                db.update("INSERT INTO inventory SELECT ?, 25 WHERE NOT EXISTS (SELECT 1 FROM inventory WHERE id=?)",
                          p.id(), p.id());
            }
        }
    }

    @GetMapping("/stock")
    public Map<Integer,Integer> stock() {
        Map<Integer,Integer> result = new HashMap<>();
        db.query("SELECT id, stock FROM inventory", rs -> {
            result.put(rs.getInt(1), rs.getInt(2));
        });
        return result;
    }

    @PostMapping("/orders")
    @ResponseStatus(CREATED)
    @Transactional
    public Receipt order(@Valid @RequestBody Checkout request) {
        UUID id = UUID.randomUUID();
        int total = 0;
        // Acquire inventory locks in a consistent order for overlapping carts.
        var lines = new TreeMap<>(request.items());
        for (var line : lines.entrySet()) {
            Product product = products.get(line.getKey());
            if (product == null) throw new ResponseStatusException(BAD_REQUEST);
            int qty = line.getValue();
            if (db.update("UPDATE inventory SET stock=stock-? WHERE id=? AND stock>=?",
                          qty, product.id(), qty) != 1) {
                throw new ResponseStatusException(CONFLICT);
            }
            total += qty * product.price();
        }
        db.update("INSERT INTO orders(id,email,address,total) VALUES(?,?,?,?)",
                  id, request.email(), request.address(), total);
        lines.forEach((key, qty) -> db.update("INSERT INTO order_items VALUES(?,?,?,?)",
                                            id, key, qty, products.get(key).price()));
        return new Receipt(id, total);
    }
}
