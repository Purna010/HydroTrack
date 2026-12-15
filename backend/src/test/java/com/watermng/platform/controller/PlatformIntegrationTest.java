package com.watermng.platform.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.watermng.platform.dto.LoginRequest;
import com.watermng.platform.dto.RegisterRequest;
import com.watermng.platform.dto.VerifyAdminRequest;
import com.watermng.platform.model.User;
import com.watermng.platform.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
public class PlatformIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ObjectMapper objectMapper;

    private RegisterRequest registerRequest;

    @BeforeEach
    public void setup() {
        userRepository.findByUsername("integration_admin").ifPresent(userRepository::delete);
        userRepository.findByUsername("integration_resident").ifPresent(userRepository::delete);

        registerRequest = new RegisterRequest();
        registerRequest.setUsername("integration_admin");
        registerRequest.setPassword("secure_pass_123");
        registerRequest.setEmail("admin@integration.com");
        registerRequest.setFullName("Integration Admin");
        registerRequest.setRole("ADMIN");
    }

    @Test
    public void testAuthAndOnboardingLifecycle() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("User registered successfully"));

        User savedUser = userRepository.findByUsername("integration_admin").orElseThrow();
        String code = savedUser.getVerificationCode();

        VerifyAdminRequest verifyReq = new VerifyAdminRequest();
        verifyReq.setUsername("integration_admin");
        verifyReq.setCode(code);

        mockMvc.perform(post("/api/auth/verify-admin")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(verifyReq)))
                .andExpect(status().isOk());

        LoginRequest loginRequest = new LoginRequest();
        loginRequest.setUsername("integration_admin");
        loginRequest.setPassword("secure_pass_123");

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").exists())
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andReturn();

        String responseString = loginResult.getResponse().getContentAsString();
        Map<?, ?> responseMap = objectMapper.readValue(responseString, Map.class);
        String token = (String) responseMap.get("token");
        assertNotNull(token);

        String authHeader = "Bearer " + token;

        mockMvc.perform(get("/api/auth/profile")
                .header("Authorization", authHeader))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("integration_admin"))
                .andExpect(jsonPath("$.role").value("ADMIN"));

        String apartmentJson = "{\"name\":\"Oceanic Heights\",\"address\":\"Beach Road, Vizag\",\"totalFlats\":50}";
        mockMvc.perform(post("/api/apartments")
                .header("Authorization", authHeader)
                .contentType(MediaType.APPLICATION_JSON)
                .content(apartmentJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.name").value("Oceanic Heights"));
    }

    @Test
    public void testAccessDeniedForNonAdmin() throws Exception {
        RegisterRequest residentReg = new RegisterRequest();
        residentReg.setUsername("integration_resident");
        residentReg.setPassword("secure_pass_123");
        residentReg.setEmail("resident@integration.com");
        residentReg.setFullName("Integration Resident");
        residentReg.setRole("RESIDENT");

        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(residentReg)))
                .andExpect(status().isOk());

        LoginRequest loginRequest = new LoginRequest();
        loginRequest.setUsername("integration_resident");
        loginRequest.setPassword("secure_pass_123");

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn();

        String responseString = loginResult.getResponse().getContentAsString();
        Map<?, ?> responseMap = objectMapper.readValue(responseString, Map.class);
        String token = (String) responseMap.get("token");
        String authHeader = "Bearer " + token;

        String apartmentJson = "{\"name\":\"Oceanic Heights\",\"address\":\"Beach Road\",\"totalFlats\":50}";
        mockMvc.perform(post("/api/apartments")
                .header("Authorization", authHeader)
                .contentType(MediaType.APPLICATION_JSON)
                .content(apartmentJson))
                .andExpect(status().isForbidden());
    }
}
