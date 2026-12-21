package com.example.backend.apartment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.file.Path;
import javax.sql.DataSource;
import com.example.backend.auth.AppUserRepository;
import com.example.backend.auth.UserDto;
import com.example.backend.security.TokenStore;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.json.JsonMapper;

/** HT3.13: hồ sơ nhân khẩu, tạm trú/tạm vắng, lịch sử biến động. */
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:ht313-residents;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class ResidentRecordsApiTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired DataSource dataSource;
    @Autowired AppUserRepository users;
    @Autowired TokenStore tokens;
    @Autowired JsonMapper mapper;

    @BeforeAll
    void migrate() {
        new ResourceDatabasePopulator(
                new FileSystemResource(Path.of("..", "database", "05_sprint2_receivables.sql")), new ClassPathResource("h2/v2-row-version.sql"),
                new FileSystemResource(Path.of("..", "database", "12_ht3_bluemoon_tables.sql")),
                new FileSystemResource(Path.of("..", "database", "15_v2_resident_event_detail.sql")))
                .execute(dataSource);
    }

    @BeforeEach
    void seed() {
        jdbc.update("DELETE FROM resident_registrations");
        jdbc.update("DELETE FROM resident_events");
        jdbc.update("DELETE FROM residents");
        jdbc.update("DELETE FROM apartments");
        jdbc.update("DELETE FROM app_users");
        jdbc.update("INSERT INTO app_users(id,username,password_hash,role_code) VALUES "
                + "(1,'records_bql','unused','BQL'),(2,'records_kt','unused','ACCOUNTANT')");
        jdbc.update("INSERT INTO apartments(id,code,area_m2) VALUES (101,'A101',70),(102,'A102',60)");
        jdbc.update("INSERT INTO residents(id,apartment_id,full_name,is_head,status) VALUES "
                + "(1001,101,'Resident A',TRUE,'ACTIVE')");
    }

    @Test
    void createStoresProfileAndMovedInEvent() throws Exception {
        String body = """
                {"fullName":"Nguyễn Văn B","phone":null,"isHead":false,"gender":"MALE",
                 "dateOfBirth":"1990-05-20","idNumber":"001090000001","relationship":"Con",
                 "movedInOn":"2026-12-01"}
                """;
        long id = idOf(write(post("/api/v1/apartments/101/residents"), body, 1)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.gender").value("MALE"))
                .andExpect(jsonPath("$.dateOfBirth").value("1990-05-20"))
                .andExpect(jsonPath("$.idNumber").value("0001"))
                .andExpect(jsonPath("$.relationship").value("Con"))
                .andExpect(jsonPath("$.movedInOn").value("2026-12-01")));
        String listJson = mvc.perform(get("/api/v1/apartments/101/residents").header("Authorization", bearer(2)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[1].id").value(id))
                .andExpect(jsonPath("$[1].idNumber").value("0001"))
                .andReturn().getResponse().getContentAsString();
        assertEquals(false, listJson.contains("001090000001"));
        mvc.perform(get("/api/v1/apartments/101/resident-events").header("Authorization", bearer(2)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].residentId").value(id))
                .andExpect(jsonPath("$[0].eventType").value("MOVED_IN"))
                .andExpect(jsonPath("$[0].occurredOn").value("2026-12-01"));
    }

    @Test
    void validatesProfileFieldsAndUniqueIdNumber() throws Exception {
        String base = "{\"fullName\":\"X\",\"isHead\":false,";
        write(post("/api/v1/apartments/101/residents"), base + "\"gender\":\"M\"}", 1)
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("gender"));
        write(post("/api/v1/apartments/101/residents"), base + "\"idNumber\":\"12345\"}", 1)
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("idNumber"));
        write(post("/api/v1/apartments/101/residents"), base + "\"dateOfBirth\":\"2999-01-01\"}", 1)
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("dateOfBirth"));
        write(post("/api/v1/apartments/101/residents"), base + "\"idNumber\":\"001090000009\"}", 1)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.idNumber").value("0009"));
        write(post("/api/v1/apartments/102/residents"), base + "\"idNumber\":\"001090000009\"}", 1)
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ID_NUMBER_EXISTS"));
    }

    @Test
    void patchWithoutIdNumberPreservesStoredCccdAndStillMasksResponse() throws Exception {
        long id = idOf(write(post("/api/v1/apartments/101/residents"),
                "{\"fullName\":\"Cư dân CCCD\",\"isHead\":false,\"idNumber\":\"001090000077\"}", 1)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.idNumber").value("0077")));

        write(patch("/api/v1/residents/" + id), "{\"relationship\":\"Vợ\",\"version\":0}", 1)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idNumber").value("0077"))
                .andExpect(jsonPath("$.version").value(1));
        assertEquals("001090000077",
                jdbc.queryForObject("SELECT id_number FROM residents WHERE id = ?", String.class, id));
        write(post("/api/v1/apartments/102/residents"),
                "{\"fullName\":\"Trùng CCCD\",\"isHead\":false,\"idNumber\":\"001090000077\"}", 1)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ID_NUMBER_EXISTS"));

        write(patch("/api/v1/residents/" + id), "{\"idNumber\":\"001090000088\",\"version\":1}", 1)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idNumber").value("0088"))
                .andExpect(jsonPath("$.version").value(2));
        assertEquals("001090000088",
                jdbc.queryForObject("SELECT id_number FROM residents WHERE id = ?", String.class, id));
    }

    @Test
    void headChangeProfileUpdateAndMoveOutAreRecorded() throws Exception {
        write(patch("/api/v1/residents/1001"), "{\"isHead\":false,\"version\":0}", 1).andExpect(status().isOk());
        write(patch("/api/v1/residents/1001"), "{\"relationship\":\"Chủ hộ cũ\",\"version\":1}", 1).andExpect(status().isOk());
        write(post("/api/v1/residents/1001/move-out"), "{\"movedOutOn\":\"2026-12-10\",\"version\":2}", 1)
                .andExpect(status().isOk());
        assertEquals(java.util.List.of("HEAD_REMOVED", "MOVED_OUT", "PROFILE_UPDATED"), jdbc.queryForList(
                "SELECT event_type FROM resident_events WHERE resident_id=1001 ORDER BY event_type", String.class));
    }

    @Test
    void temporaryAbsenceLifecycle() throws Exception {
        String body = """
                {"kind":"TEMP_ABSENCE","startsOn":"2026-12-01","endsOn":"2027-01-31",
                 "address":"Đà Nẵng","reason":"Công tác"}
                """;
        long id = idOf(write(post("/api/v1/residents/1001/registrations"), body, 1)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.kind").value("TEMP_ABSENCE"))
                .andExpect(jsonPath("$.residentName").value("Resident A")));
        write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"2027-01-15\",\"reason\":\"Trùng\"}", 1)
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("REGISTRATION_OVERLAP"));
        write(post("/api/v1/registrations/" + id + "/end"), "{\"endedOn\":\"2026-11-01\"}", 1)
                .andExpect(status().isBadRequest());
        write(post("/api/v1/registrations/" + id + "/end"), "{\"endedOn\":\"2026-12-20\"}", 1)
                .andExpect(status().isOk()).andExpect(jsonPath("$.endsOn").value("2026-12-20"));
        write(post("/api/v1/registrations/" + id + "/end"), "{\"endedOn\":\"2026-12-25\"}", 1)
                .andExpect(status().isConflict());
        mvc.perform(get("/api/v1/apartments/101/registrations").header("Authorization", bearer(2)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void registrationRequiresReasonKindAndBqlRole() throws Exception {
        write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"OTHER\",\"startsOn\":\"2026-12-01\",\"reason\":\"x\"}", 1)
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("kind"));
        write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_RESIDENCE\",\"startsOn\":\"2026-12-01\"}", 1)
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("reason"));
        write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_RESIDENCE\",\"startsOn\":\"2026-12-01\",\"reason\":\"x\"}", 2)
                .andExpect(status().isForbidden());
        write(post("/api/v1/residents/9999/registrations"),
                "{\"kind\":\"TEMP_RESIDENCE\",\"startsOn\":\"2026-12-01\",\"reason\":\"x\"}", 1)
                .andExpect(status().isNotFound());
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM resident_registrations", Integer.class));
    }

    @Test
    void registrationAcceptsLongReasonUpTo500CharactersAndRecordsFullEventDetail() throws Exception {
        String reason500 = "L".repeat(500);
        write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"2026-12-01\",\"reason\":\"" + reason500 + "\"}", 1)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.reason").value(reason500));
        mvc.perform(get("/api/v1/apartments/101/resident-events").header("Authorization", bearer(2)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].eventType").value("TEMP_ABSENCE"))
                .andExpect(jsonPath("$[0].detail").value(reason500));
        String reason501 = "L".repeat(501);
        write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_RESIDENCE\",\"startsOn\":\"2026-12-01\",\"reason\":\"" + reason501 + "\"}", 1)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("reason"));
    }

    @Test
    void concurrentOverlappingRegistrationsAllowOnlyOne() throws Exception {
        String auth1 = bearer(1);
        String auth2 = bearer(1);
        var ready = new java.util.concurrent.CountDownLatch(2);
        var start = new java.util.concurrent.CountDownLatch(1);
        var executor = java.util.concurrent.Executors.newFixedThreadPool(2);
        try {
            var first = executor.submit(() -> {
                ready.countDown();
                if (!start.await(10, java.util.concurrent.TimeUnit.SECONDS)) {
                    throw new IllegalStateException("Start timeout");
                }
                return mvc.perform(post("/api/v1/residents/1001/registrations")
                        .header("Authorization", auth1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"2026-12-01\",\"reason\":\"A\"}"))
                        .andReturn().getResponse();
            });
            var second = executor.submit(() -> {
                ready.countDown();
                if (!start.await(10, java.util.concurrent.TimeUnit.SECONDS)) {
                    throw new IllegalStateException("Start timeout");
                }
                return mvc.perform(post("/api/v1/residents/1001/registrations")
                        .header("Authorization", auth2)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"2026-12-05\",\"reason\":\"B\"}"))
                        .andReturn().getResponse();
            });
            org.junit.jupiter.api.Assertions.assertTrue(ready.await(10, java.util.concurrent.TimeUnit.SECONDS));
            start.countDown();
            var r1 = first.get(20, java.util.concurrent.TimeUnit.SECONDS);
            var r2 = second.get(20, java.util.concurrent.TimeUnit.SECONDS);
            var statuses = java.util.stream.Stream.of(r1.getStatus(), r2.getStatus()).sorted().toList();
            assertEquals(java.util.List.of(201, 409), statuses);
            var rejected = r1.getStatus() == 409 ? r1 : r2;
            assertEquals("REGISTRATION_OVERLAP", mapper.readTree(rejected.getContentAsString()).get("code").asString());
            assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM resident_registrations", Integer.class));
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void concurrentEndRegistrationAllowsOnlyOneEvent() throws Exception {
        long regId = idOf(write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"2026-12-01\",\"reason\":\"Công tác\"}", 1)
                .andExpect(status().isCreated()));
        String auth1 = bearer(1);
        String auth2 = bearer(1);
        var ready = new java.util.concurrent.CountDownLatch(2);
        var start = new java.util.concurrent.CountDownLatch(1);
        var executor = java.util.concurrent.Executors.newFixedThreadPool(2);
        try {
            var first = executor.submit(() -> {
                ready.countDown();
                if (!start.await(10, java.util.concurrent.TimeUnit.SECONDS)) {
                    throw new IllegalStateException("Start timeout");
                }
                return mvc.perform(post("/api/v1/registrations/" + regId + "/end")
                        .header("Authorization", auth1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"endedOn\":\"2026-12-20\"}"))
                        .andReturn().getResponse();
            });
            var second = executor.submit(() -> {
                ready.countDown();
                if (!start.await(10, java.util.concurrent.TimeUnit.SECONDS)) {
                    throw new IllegalStateException("Start timeout");
                }
                return mvc.perform(post("/api/v1/registrations/" + regId + "/end")
                        .header("Authorization", auth2)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"endedOn\":\"2026-12-20\"}"))
                        .andReturn().getResponse();
            });
            org.junit.jupiter.api.Assertions.assertTrue(ready.await(10, java.util.concurrent.TimeUnit.SECONDS));
            start.countDown();
            var r1 = first.get(20, java.util.concurrent.TimeUnit.SECONDS);
            var r2 = second.get(20, java.util.concurrent.TimeUnit.SECONDS);
            var statuses = java.util.stream.Stream.of(r1.getStatus(), r2.getStatus()).sorted().toList();
            assertEquals(java.util.List.of(200, 409), statuses);
            var rejected = r1.getStatus() == 409 ? r1 : r2;
            assertEquals("REGISTRATION_ALREADY_ENDED",
                    mapper.readTree(rejected.getContentAsString()).get("code").asString());
            assertEquals(1, jdbc.queryForObject(
                    "SELECT COUNT(*) FROM resident_events WHERE event_type = 'REGISTRATION_ENDED'", Integer.class));
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void moveOutEndsOpenRegistrationsAndRecordsEventsInSameTransaction() throws Exception {
        long openAbsence = idOf(write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"2026-12-01\",\"reason\":\"Công tác\"}", 1)
                .andExpect(status().isCreated()));
        long futureEndResidence = idOf(write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_RESIDENCE\",\"startsOn\":\"2026-12-01\",\"endsOn\":\"2026-12-31\",\"reason\":\"Ở nhờ\"}", 1)
                .andExpect(status().isCreated()));
        long pastAbsence = idOf(write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"2026-11-01\",\"endsOn\":\"2026-11-15\",\"reason\":\"Đã xong\"}", 1)
                .andExpect(status().isCreated()));
        long upcomingResidence = idOf(write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_RESIDENCE\",\"startsOn\":\"2027-01-10\",\"endsOn\":\"2027-01-25\",\"reason\":\"Dự kiến\"}", 1)
                .andExpect(status().isCreated()));

        write(post("/api/v1/residents/1001/move-out"), "{\"movedOutOn\":\"2026-12-10\",\"version\":0}", 1)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("MOVED_OUT"))
                .andExpect(jsonPath("$.movedOutOn").value("2026-12-10"));

        assertEquals(java.time.LocalDate.of(2026, 12, 10), jdbc.queryForObject(
                "SELECT ends_on FROM resident_registrations WHERE id = ?", java.time.LocalDate.class, openAbsence));
        assertEquals(java.time.LocalDate.of(2026, 12, 10), jdbc.queryForObject(
                "SELECT ends_on FROM resident_registrations WHERE id = ?", java.time.LocalDate.class, futureEndResidence));
        assertEquals(java.time.LocalDate.of(2026, 11, 15), jdbc.queryForObject(
                "SELECT ends_on FROM resident_registrations WHERE id = ?", java.time.LocalDate.class, pastAbsence));
        assertEquals(java.time.LocalDate.of(2027, 1, 10), jdbc.queryForObject(
                "SELECT ends_on FROM resident_registrations WHERE id = ?", java.time.LocalDate.class, upcomingResidence));

        assertEquals(3, jdbc.queryForObject(
                "SELECT COUNT(*) FROM resident_events WHERE resident_id = 1001 AND event_type = 'REGISTRATION_ENDED'",
                Integer.class));
        assertEquals(java.util.List.of(
                "Hủy tạm trú dự kiến từ 10/01/2027",
                "Kết thúc tạm trú",
                "Kết thúc tạm vắng"),
                jdbc.queryForList(
                        "SELECT detail FROM resident_events WHERE resident_id = 1001 AND event_type = 'REGISTRATION_ENDED' ORDER BY detail",
                        String.class));
        assertEquals(1, jdbc.queryForObject(
                "SELECT COUNT(*) FROM resident_events WHERE resident_id = 1001 AND event_type = 'MOVED_OUT'",
                Integer.class));
    }

    @Test
    void moveOutBeforeStartDateCancelsUpcomingAbsenceAndResidenceWithClearEventDetail() throws Exception {
        // CX-1-03 · QĐ-V2-08: cư dân chuyển đi ngày 14/12 trước khai báo bắt đầu 28/12 và 29/12.
        long upcomingAbsence = idOf(write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"2026-12-28\",\"reason\":\"Công tác cuối năm\"}", 1)
                .andExpect(status().isCreated()));
        long upcomingResidence = idOf(write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_RESIDENCE\",\"startsOn\":\"2026-12-29\",\"reason\":\"Ở nhờ dự kiến\"}", 1)
                .andExpect(status().isCreated()));

        write(post("/api/v1/residents/1001/move-out"), "{\"movedOutOn\":\"2026-12-14\",\"version\":0}", 1)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("MOVED_OUT"));

        assertEquals(java.time.LocalDate.of(2026, 12, 28), jdbc.queryForObject(
                "SELECT ends_on FROM resident_registrations WHERE id = ?", java.time.LocalDate.class, upcomingAbsence));
        assertEquals(java.time.LocalDate.of(2026, 12, 29), jdbc.queryForObject(
                "SELECT ends_on FROM resident_registrations WHERE id = ?", java.time.LocalDate.class, upcomingResidence));

        assertEquals(java.util.List.of(
                "Hủy tạm trú dự kiến từ 29/12/2026",
                "Hủy tạm vắng dự kiến từ 28/12/2026"),
                jdbc.queryForList(
                        "SELECT detail FROM resident_events WHERE resident_id = 1001 AND event_type = 'REGISTRATION_ENDED' ORDER BY detail",
                        String.class));
        assertEquals(java.util.List.of(java.time.LocalDate.of(2026, 12, 14), java.time.LocalDate.of(2026, 12, 14)),
                jdbc.queryForList(
                        "SELECT occurred_on FROM resident_events WHERE resident_id = 1001 AND event_type = 'REGISTRATION_ENDED'",
                        java.time.LocalDate.class));
    }

    @Test
    void rejectsSameDayRegistrationRegardlessOfOrderAndAllowsOneDayAsNextDayEnd() throws Exception {
        // CX-22-01 · QĐ-V2-08: ngày kết thúc phải sau ngày bắt đầu cho cả hai loại và cả hai thứ tự nhập.
        String expectedMessage = "Ngày kết thúc phải sau ngày bắt đầu. Nếu chỉ một ngày, hãy chọn ngày hôm sau.";
        long resident2 = idOf(write(post("/api/v1/apartments/102/residents"),
                "{\"fullName\":\"Cư dân F03\",\"movedInOn\":\"2026-12-01\"}", 1)
                .andExpect(status().isCreated()));

        for (String kind : java.util.List.of("TEMP_ABSENCE", "TEMP_RESIDENCE")) {
            // Thứ tự 1: thử 10/12–10/12 trước, sau đó tạo 06/12–13/12.
            write(post("/api/v1/residents/1001/registrations"),
                    "{\"kind\":\"" + kind + "\",\"startsOn\":\"2026-12-10\",\"endsOn\":\"2026-12-10\",\"reason\":\"Cùng ngày\"}", 1)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.field").value("endsOn"))
                    .andExpect(jsonPath("$.message").value(expectedMessage));
            write(post("/api/v1/residents/1001/registrations"),
                    "{\"kind\":\"" + kind + "\",\"startsOn\":\"2026-12-06\",\"endsOn\":\"2026-12-13\",\"reason\":\"Đợt dài\"}", 1)
                    .andExpect(status().isCreated());

            // Thứ tự 2: tạo 06/12–13/12 trước, sau đó thử 10/12–10/12 -> vẫn trả 400 tại endsOn (không phụ thuộc thứ tự).
            write(post("/api/v1/residents/" + resident2 + "/registrations"),
                    "{\"kind\":\"" + kind + "\",\"startsOn\":\"2026-12-06\",\"endsOn\":\"2026-12-13\",\"reason\":\"Đợt dài\"}", 1)
                    .andExpect(status().isCreated());
            write(post("/api/v1/residents/" + resident2 + "/registrations"),
                    "{\"kind\":\"" + kind + "\",\"startsOn\":\"2026-12-10\",\"endsOn\":\"2026-12-10\",\"reason\":\"Cùng ngày\"}", 1)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.field").value("endsOn"))
                    .andExpect(jsonPath("$.message").value(expectedMessage));

            // Ngày kết thúc trước ngày bắt đầu cũng bị từ chối với cùng lỗi tại endsOn.
            write(post("/api/v1/residents/1001/registrations"),
                    "{\"kind\":\"" + kind + "\",\"startsOn\":\"2026-12-15\",\"endsOn\":\"2026-12-14\",\"reason\":\"Ngược ngày\"}", 1)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.field").value("endsOn"))
                    .andExpect(jsonPath("$.message").value(expectedMessage));

            // Khai báo một ngày chọn ngày kết thúc là hôm sau (15/12 -> 16/12) thì hợp lệ.
            long oneDayId = idOf(write(post("/api/v1/residents/1001/registrations"),
                    "{\"kind\":\"" + kind + "\",\"startsOn\":\"2026-12-15\",\"endsOn\":\"2026-12-16\",\"reason\":\"Một ngày\"}", 1)
                    .andExpect(status().isCreated()));

            // Kết thúc hôm nay đúng ngày bắt đầu vẫn hoạt động bình thường.
            write(post("/api/v1/registrations/" + oneDayId + "/end"),
                    "{\"endedOn\":\"2026-12-15\"}", 1)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.endsOn").value("2026-12-15"));
        }
    }

    @Test
    void registrationAllowsStartingOnExactEndDateOfPreviousRegistration() throws Exception {
        long firstId = idOf(write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"2026-12-01\",\"reason\":\"Đợt 1\"}", 1)
                .andExpect(status().isCreated()));
        write(post("/api/v1/registrations/" + firstId + "/end"), "{\"endedOn\":\"2026-12-10\"}", 1)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.endsOn").value("2026-12-10"));

        write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"2026-12-09\",\"reason\":\"Trùng ngày cuối\"}", 1)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("REGISTRATION_OVERLAP"));

        write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"2026-12-10\",\"reason\":\"Nối tiếp đúng ngày kết thúc\"}", 1)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.startsOn").value("2026-12-10"));
    }

    @Test
    void headAssignedEventDateNeverFollowsMoveOutDate() throws Exception {
        // Trường hợp 1: tạo chủ hộ với ngày chuyển đến lùi về quá khứ rồi chuyển đi trước hôm nay.
        long backdatedHeadId = idOf(write(post("/api/v1/apartments/102/residents"),
                "{\"fullName\":\"Chủ hộ quá khứ\",\"isHead\":true,\"movedInOn\":\"2026-12-01\"}", 1)
                .andExpect(status().isCreated()));
        assertEquals(java.time.LocalDate.of(2026, 12, 1), jdbc.queryForObject(
                "SELECT occurred_on FROM resident_events WHERE resident_id = ? AND event_type = 'HEAD_ASSIGNED'",
                java.time.LocalDate.class, backdatedHeadId));
        write(post("/api/v1/residents/" + backdatedHeadId + "/move-out"),
                "{\"movedOutOn\":\"2026-12-10\",\"version\":0}", 1)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("MOVED_OUT"));

        // Trường hợp 2: đặt chủ hộ hôm nay qua PATCH thì không cho chuyển đi lùi trước ngày đặt chủ hộ.
        long promotedId = idOf(write(post("/api/v1/apartments/102/residents"),
                "{\"fullName\":\"Chủ hộ mới\",\"isHead\":false,\"movedInOn\":\"2026-12-01\"}", 1)
                .andExpect(status().isCreated()));
        write(patch("/api/v1/residents/" + promotedId), "{\"isHead\":true,\"version\":0}", 1)
                .andExpect(status().isOk());
        var today = java.time.LocalDate.now(ResidentEventLog.LOCAL_ZONE);
        write(post("/api/v1/residents/" + promotedId + "/move-out"),
                "{\"movedOutOn\":\"" + today.minusDays(1) + "\",\"version\":1}", 1)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("movedOutOn"));
        write(post("/api/v1/residents/" + promotedId + "/move-out"),
                "{\"movedOutOn\":\"" + today + "\",\"version\":1}", 1)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("MOVED_OUT"));
    }

    @Test
    void rejectsMoveInBeforeBirthRegistrationBeforeMoveInAndUnicodeBlankText() throws Exception {
        // CX-1-06: chuyển đến trước ngày sinh (POST) và sửa ngày sinh sau ngày chuyển đến (PATCH).
        write(post("/api/v1/apartments/101/residents"),
                "{\"fullName\":\"Ngày sai\",\"dateOfBirth\":\"2020-05-01\",\"movedInOn\":\"2020-04-30\"}", 1)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("movedInOn"));

        long id = idOf(write(post("/api/v1/apartments/101/residents"),
                "{\"fullName\":\"Hợp lệ\",\"dateOfBirth\":\"2020-05-01\",\"movedInOn\":\"2020-05-01\"}", 1)
                .andExpect(status().isCreated()));

        write(patch("/api/v1/residents/" + id), "{\"dateOfBirth\":\"2020-05-02\",\"version\":0}", 1)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("dateOfBirth"));

        // CX-1-06: khai báo tạm trú/tạm vắng bắt đầu trước ngày chuyển đến.
        write(post("/api/v1/residents/" + id + "/registrations"),
                "{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"2020-04-30\",\"reason\":\"Công tác\"}", 1)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("startsOn"));
        write(post("/api/v1/residents/" + id + "/registrations"),
                "{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"2020-05-01\",\"reason\":\"Công tác\"}", 1)
                .andExpect(status().isCreated());

        // CX-1-04: tên và lý do chỉ gồm khoảng trắng Unicode (U+00A0, U+3000, U+FEFF) bị từ chối 400.
        for (String blank : java.util.List.of("\u00A0", "\u3000", "\uFEFF", " \u00A0 ")) {
            write(post("/api/v1/apartments/101/residents"),
                    "{\"fullName\":\"" + blank + "\"}", 1)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.field").value("fullName"));
            write(patch("/api/v1/residents/" + id),
                    "{\"fullName\":\"" + blank + "\",\"version\":0}", 1)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.field").value("fullName"));
            write(post("/api/v1/residents/" + id + "/registrations"),
                    "{\"kind\":\"TEMP_RESIDENCE\",\"startsOn\":\"2026-12-01\",\"reason\":\"" + blank + "\"}", 1)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.field").value("reason"));
        }
    }

    @Test
    void cancelUpcomingRegistrationFreesItsDatesAndRecordsCancellation() throws Exception {
        String starts = day(10);
        long id = idOf(write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"" + starts + "\",\"reason\":\"Nhập nhầm\"}", 1)
                .andExpect(status().isCreated()));
        write(post("/api/v1/registrations/" + id + "/cancel"), "{}", 2).andExpect(status().isForbidden());
        write(post("/api/v1/registrations/" + id + "/cancel"), "{}", 1).andExpect(status().isOk())
                .andExpect(jsonPath("$.startsOn").value(starts))
                .andExpect(jsonPath("$.endsOn").value(starts));
        var event = jdbc.queryForMap("SELECT occurred_on, detail FROM resident_events "
                + "WHERE resident_id = 1001 AND event_type = 'REGISTRATION_ENDED'");
        assertEquals(day(0), event.get("occurred_on").toString());
        assertEquals("Hủy tạm vắng dự kiến từ " + java.time.LocalDate.parse(starts)
                .format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy")), event.get("detail"));
        write(post("/api/v1/registrations/" + id + "/cancel"), "{}", 1).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("REGISTRATION_ALREADY_ENDED"));
        write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"" + day(8) + "\",\"reason\":\"Bản đúng\"}", 1)
                .andExpect(status().isCreated());
    }

    @Test
    void cancelRejectsStartedOrUnknownRegistration() throws Exception {
        long id = idOf(write(post("/api/v1/residents/1001/registrations"),
                "{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"" + day(0) + "\",\"reason\":\"Đang vắng\"}", 1)
                .andExpect(status().isCreated()));
        write(post("/api/v1/registrations/" + id + "/cancel"), "{}", 1).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("REGISTRATION_ALREADY_STARTED"));
        assertEquals(1, jdbc.queryForObject(
                "SELECT COUNT(*) FROM resident_registrations WHERE ends_on IS NULL", Integer.class));
        write(post("/api/v1/registrations/999999/cancel"), "{}", 1).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("REGISTRATION_NOT_FOUND"));
    }

    @Test
    void movedInDateCanBeCorrectedAndIsRecordedInHistory() throws Exception {
        long id = idOf(write(post("/api/v1/apartments/101/residents"), "{\"fullName\":\"Trần Ở Lâu\"}", 1)
                .andExpect(status().isCreated()));
        write(patch("/api/v1/residents/" + id), "{\"movedInOn\":\"2020-05-01\",\"version\":0}", 1)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.movedInOn").value("2020-05-01"))
                .andExpect(jsonPath("$.version").value(1));
        String detail = jdbc.queryForObject("SELECT detail FROM resident_events WHERE resident_id = ? "
                + "AND event_type = 'PROFILE_UPDATED'", String.class, id);
        assertEquals("Sửa ngày chuyển đến từ " + java.time.LocalDate.parse(day(0))
                .format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy")) + " thành 01/05/2020", detail);
        write(post("/api/v1/residents/" + id + "/registrations"),
                "{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"" + day(-7) + "\",\"reason\":\"Về quê\"}", 1)
                .andExpect(status().isCreated());
    }

    @Test
    void movedInDateCorrectionKeepsDateRules() throws Exception {
        long id = idOf(write(post("/api/v1/apartments/101/residents"),
                "{\"fullName\":\"Lê C\",\"dateOfBirth\":\"2000-01-01\",\"movedInOn\":\"2020-01-01\"}", 1)
                .andExpect(status().isCreated()));
        write(post("/api/v1/residents/" + id + "/registrations"),
                "{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"2021-01-01\",\"endsOn\":\"2021-02-01\",\"reason\":\"x\"}", 1)
                .andExpect(status().isCreated());
        for (String bad : java.util.List.of("\"" + day(1) + "\"", "\"1999-12-31\"", "\"2021-01-02\"", "null", "\"abc\"")) {
            write(patch("/api/v1/residents/" + id), "{\"movedInOn\":" + bad + ",\"version\":0}", 1)
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("movedInOn"));
        }
        write(patch("/api/v1/residents/" + id), "{\"movedInOn\":\"2021-01-01\",\"version\":0}", 1)
                .andExpect(status().isOk());
    }

    @Test
    void phoneMustLookLikeAPhoneNumberButOldValuesDoNotBlockOtherEdits() throws Exception {
        for (String bad : java.util.List.of("abc xyz", "123", "+", "0900-000-00a", "1234567890123456")) {
            write(post("/api/v1/apartments/101/residents"),
                    "{\"fullName\":\"X\",\"phone\":\"" + bad + "\"}", 1)
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("phone"));
        }
        for (String good : java.util.List.of("0900000001", "+84 900 000 001", "(024) 3869-4242")) {
            write(post("/api/v1/apartments/101/residents"),
                    "{\"fullName\":\"X\",\"phone\":\"" + good + "\"}", 1)
                    .andExpect(status().isCreated()).andExpect(jsonPath("$.phone").value(good));
        }
        jdbc.update("UPDATE residents SET phone = 'máy bàn' WHERE id = 1001");
        write(patch("/api/v1/residents/1001"),
                "{\"fullName\":\"Tên Mới\",\"phone\":\"máy bàn\",\"version\":0}", 1).andExpect(status().isOk());
    }

    private static String day(int offset) {
        return java.time.LocalDate.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh")).plusDays(offset).toString();
    }

    private ResultActions write(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request,
            String body, long userId) throws Exception {
        return mvc.perform(request.header("Authorization", bearer(userId))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private long idOf(ResultActions result) throws Exception {
        return mapper.readTree(result.andReturn().getResponse().getContentAsString()).get("id").asLong();
    }

    private String bearer(long id) {
        var user = users.findById(id).orElseThrow();
        return "Bearer " + tokens.issue(new UserDto(id, user.getUsername(), user.getRoleCode()),
                user.getSessionChangedAt()).value();
    }
}
