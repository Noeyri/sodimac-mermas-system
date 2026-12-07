package pe.sodimac.mermas.controller;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.multipart.MultipartFile;
import pe.sodimac.mermas.dto.ReporteMermaRequestDTO;
import pe.sodimac.mermas.dto.ReporteMermaResponseDTO;
import pe.sodimac.mermas.service.ServicioMermas;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentCaptor.forClass;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ControladorRegistroMermaTest {

    private ServicioMermas servicioMermas;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        servicioMermas = mock(ServicioMermas.class);
        mockMvc = MockMvcBuilders.standaloneSetup(new ControladorRegistroMerma(servicioMermas)).build();
    }

    @Test
    void registroRequiresTheFotoMultipartPart() throws Exception {
        mockMvc.perform(multipart("/api/mermas")
                        .param("sku", "SKU-1001")
                        .param("idUbicacion", "1")
                        .param("idMotivo", "1")
                        .param("cantidad", "2")
                        .principal(new TestingAuthenticationToken("operario1", null, "ROLE_OPERARIO")))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(servicioMermas);
    }

    @Test
    void registroAcceptsTheDocumentedMultipartFieldsAndReturnsCreated() throws Exception {
        when(servicioMermas.registrarMerma(any(ReporteMermaRequestDTO.class), any(), eq("operario1")))
                .thenReturn(new ReporteMermaResponseDTO(12, "Pendiente de validación"));
        MockMultipartFile foto = new MockMultipartFile("foto", "damage.jpg", "image/jpeg", new byte[]{1, 2, 3});

        mockMvc.perform(multipart("/api/mermas")
                        .file(foto)
                        .param("sku", "SKU-1001")
                        .param("idUbicacion", "2")
                        .param("idMotivo", "3")
                        .param("cantidad", "4")
                        .param("observaciones", "Empaque dañado")
                        .principal(new TestingAuthenticationToken("operario1", null, "ROLE_OPERARIO")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.idReporte").value(12))
                .andExpect(jsonPath("$.estado").value("Pendiente de validación"));

        var dtoCaptor = forClass(ReporteMermaRequestDTO.class);
        var fotoCaptor = forClass(MultipartFile.class);
        verify(servicioMermas).registrarMerma(dtoCaptor.capture(), fotoCaptor.capture(), eq("operario1"));
        assertEquals(new ReporteMermaRequestDTO("SKU-1001", 2, 3, 4, "Empaque dañado"), dtoCaptor.getValue());
        assertEquals("damage.jpg", fotoCaptor.getValue().getOriginalFilename());
        assertArrayEquals(foto.getBytes(), fotoCaptor.getValue().getBytes());
    }
}
