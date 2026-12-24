package com.campusconnect.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Web configuration for static hosting and optional DEMO_SHOW_SQL flag.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${app.demo.show-sql:false}")
    private boolean showSql;

    public boolean isShowSql() {
        return showSql;
    }
}
