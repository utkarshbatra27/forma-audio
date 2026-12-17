package store;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties="spring.datasource.url=jdbc:h2:mem:testing")
@AutoConfigureMockMvc
class StoreTest {
    @Autowired MockMvc mvc;

    private org.springframework.test.web.servlet.ResultActions buy(String items) throws Exception {
        return mvc.perform(post("/api/orders").contentType("application/json").content("""
            {"email":"test@example.com","address":"123 Demo Street","items":%s}
            """.formatted(items)));
    }

    @Test void rejectsInvalidQuantity() throws Exception {
        buy("{\"2\":-1}").andExpect(status().isBadRequest());
    }

    @Test void calculatesPriceAndRollsBackOnStockConflict() throws Exception {
        for (int i = 0; i < 2; i++) {
            buy("{\"1\":10}").andExpect(status().isCreated())
                .andExpect(jsonPath("$.total").value(49990));
        }
        buy("{\"0\":1,\"1\":6}").andExpect(status().isConflict());
        mvc.perform(get("/api/stock")).andExpect(jsonPath("$['0']").value(25))
            .andExpect(jsonPath("$['1']").value(5));
    }
}
