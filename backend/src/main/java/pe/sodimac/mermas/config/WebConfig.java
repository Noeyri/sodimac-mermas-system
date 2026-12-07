package pe.sodimac.mermas.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import pe.sodimac.mermas.service.AlmacenEvidencias;

/** Expone ./uploads/evidencias como recurso estático en /uploads/evidencias/**. */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final AlmacenEvidencias almacen;

    public WebConfig(AlmacenEvidencias almacen) {
        this.almacen = almacen;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String ubicacion = almacen.getDirectorio().toUri().toString();
        if (!ubicacion.endsWith("/")) ubicacion += "/";
        registry.addResourceHandler("/uploads/evidencias/**").addResourceLocations(ubicacion);
    }
}
