package com.example.backend.security;

import java.time.Clock;
import java.util.List;
import jakarta.servlet.DispatcherType;
import com.example.backend.auth.AppUserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.HttpMethod;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
@EnableScheduling
public class SecurityConfig {
    @Bean
    Clock authClock() { return Clock.systemUTC(); }

    @Bean
    PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(12); }

    @Bean
    UserDetailsService disabledDefaultUser() {
        // AuthService performs database authentication. Do not generate an unrelated demo password.
        return username -> { throw new UsernameNotFoundException("Use the JSON login endpoint"); };
    }

    @Bean
    SecurityFilterChain apiSecurity(HttpSecurity http, TokenStore tokens, AppUserRepository users,
            Environment environment,
            RestAuthenticationEntryPoint entryPoint, RestAccessDeniedHandler denied,
            @Qualifier("corsConfigurationSource") CorsConfigurationSource cors) throws Exception {
        http
            // This API accepts only explicit Bearer headers, never session cookies.
            .csrf(AbstractHttpConfigurer::disable)
            .cors(c -> c.configurationSource(cors))
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .requestCache(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable)
            .httpBasic(AbstractHttpConfigurer::disable)
            .logout(AbstractHttpConfigurer::disable)
            .headers(h -> h.cacheControl(c -> c.disable()).addHeaderWriter((request, response) -> {
                if (request.getRequestURI().startsWith(request.getContextPath() + "/api/")) {
                    response.setHeader("Cache-Control", "no-store");
                }
            }))
            .exceptionHandling(e -> e.authenticationEntryPoint(entryPoint).accessDeniedHandler(denied))
            .authorizeHttpRequests(a -> {
                if (environment.acceptsProfiles(Profiles.of("test"))) {
                    a.requestMatchers(HttpMethod.GET, "/api/test/apartments", "/api/test/apartments/**")
                            .hasAnyRole("BQL", "ACCOUNTANT");
                }
                a.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers(HttpMethod.GET, "/", "/index.html", "/favicon.svg", "/assets/**").permitAll()
                .requestMatchers(HttpMethod.HEAD, "/", "/index.html", "/favicon.svg", "/assets/**").permitAll()
                .requestMatchers(HttpMethod.OPTIONS, "/api/**").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/auth/login").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/auth/logout").authenticated()
                .requestMatchers(HttpMethod.POST, "/api/v1/auth/password").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/v1/users").hasRole("BQL")
                .requestMatchers(HttpMethod.POST, "/api/v1/users", "/api/v1/users/*/password").hasRole("BQL")
                .requestMatchers(HttpMethod.PATCH, "/api/v1/users/*").hasRole("BQL")
                .requestMatchers(HttpMethod.GET, "/api/v1/apartments", "/api/v1/apartments/**")
                    .hasAnyRole("BQL", "ACCOUNTANT")
                .requestMatchers(HttpMethod.POST, "/api/v1/apartments")
                    .hasRole("BQL")
                .requestMatchers(HttpMethod.PATCH, "/api/v1/apartments/*")
                    .hasRole("BQL")
                .requestMatchers(HttpMethod.DELETE, "/api/v1/apartments/*")
                    .hasRole("BQL")
                .requestMatchers(HttpMethod.GET, "/api/v1/billing/fees", "/api/v1/billing/fees/*/rates",
                        "/api/v1/billing/periods", "/api/v1/billing/periods/*")
                    .hasAnyRole("BQL", "ACCOUNTANT")
                .requestMatchers(HttpMethod.POST, "/api/v1/billing/fees", "/api/v1/billing/fees/*/rates",
                        "/api/v1/billing/periods", "/api/v1/billing/periods/*/close")
                    .hasRole("BQL")
                .requestMatchers(HttpMethod.PATCH, "/api/v1/billing/fees/*", "/api/v1/billing/fees/*/rates/*",
                        "/api/v1/billing/periods/*/scope")
                    .hasRole("BQL")
                .requestMatchers(HttpMethod.GET, "/api/v1/receivables", "/api/v1/receivables/balances",
                        "/api/v1/receivables/*/payments", "/api/v1/payments/*/receipt")
                    .hasAnyRole("BQL", "ACCOUNTANT")
                .requestMatchers(HttpMethod.POST, "/api/v1/receivables/*/payments", "/api/v1/payments/*/void")
                    .hasRole("ACCOUNTANT")
                .requestMatchers(HttpMethod.POST, "/api/v1/receivables/preview", "/api/v1/receivables/issue")
                    .hasAnyRole("BQL", "ACCOUNTANT")
                // HT3.12: chỉ số thu hộ (cả hai vai trò nhập), đợt đóng góp (BQL mở/đóng, kế toán ghi nhận).
                .requestMatchers("/api/v1/billing/periods/*/fees/*/readings").hasAnyRole("BQL", "ACCOUNTANT")
                .requestMatchers(HttpMethod.GET, "/api/v1/donations/campaigns", "/api/v1/donations/campaigns/*/donations")
                    .hasAnyRole("BQL", "ACCOUNTANT")
                .requestMatchers(HttpMethod.POST, "/api/v1/donations/campaigns", "/api/v1/donations/campaigns/*/close")
                    .hasRole("BQL")
                .requestMatchers(HttpMethod.POST, "/api/v1/donations/campaigns/*/donations").hasRole("ACCOUNTANT")
                // HT3.15: thống kê tổng hợp.
                .requestMatchers(HttpMethod.GET, "/api/v1/statistics/overview").hasAnyRole("BQL", "ACCOUNTANT")
                .requestMatchers(HttpMethod.GET, "/api/v1/reports/periods/*",
                        "/api/v1/reports/periods/*/export.csv")
                    .hasAnyRole("BQL", "ACCOUNTANT")
                .requestMatchers(HttpMethod.GET, "/api/v1/users").hasRole("BQL")
                .requestMatchers(HttpMethod.POST, "/api/v1/users", "/api/v1/users/*/password").hasRole("BQL")
                .requestMatchers(HttpMethod.PATCH, "/api/v1/users/*").hasRole("BQL")
                .requestMatchers(HttpMethod.POST, "/api/v1/apartments/*/residents",
                        "/api/v1/residents/*/move-out").hasRole("BQL")
                .requestMatchers(HttpMethod.PATCH, "/api/v1/residents/*").hasRole("BQL")
                // HT3.13: tạm trú, tạm vắng. Đọc qua /api/v1/apartments/** ở trên.
                .requestMatchers(HttpMethod.POST, "/api/v1/residents/*/registrations",
                        "/api/v1/registrations/*/end", "/api/v1/registrations/*/cancel").hasRole("BQL")
                // HT3.14: phương tiện. Đọc qua /api/v1/apartments/** ở trên.
                .requestMatchers(HttpMethod.POST, "/api/v1/apartments/*/vehicles",
                        "/api/v1/vehicles/*/remove").hasRole("BQL")
                .anyRequest().denyAll();
            })
            .addFilterBefore(new BearerTokenFilter(tokens, users), UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource(
            @Value("${app.auth.allowed-origins:http://localhost:5173,http://127.0.0.1:5173}") List<String> origins) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(origins);
        config.setAllowedMethods(List.of("GET", "POST", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        config.setExposedHeaders(List.of("WWW-Authenticate"));
        config.setAllowCredentials(false);
        config.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }
}
