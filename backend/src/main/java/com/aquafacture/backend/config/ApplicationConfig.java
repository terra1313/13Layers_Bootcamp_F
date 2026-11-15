package com.aquafacture.backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Configuration transverse : audit JPA et planification des tâches.
 */
@Configuration
@EnableJpaAuditing
@EnableScheduling
public class ApplicationConfig {
}
