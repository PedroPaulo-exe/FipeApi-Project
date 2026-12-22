package com.projetofipe.demo.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Set;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {"http://localhost:3000", "http://127.0.0.1:3000"})
public class FipeController {

    private static final Set<String> TIPOS = Set.of("cars", "motorcycles", "trucks");
    private static final Pattern CODIGO = Pattern.compile("[0-9A-Za-z-]{1,20}");

    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Value("${fipe.api.url}")
    private String baseUrl;

    @Value("${fipe.api.token:}")
    private String token;

    @GetMapping("/{tipo}/brands")
    public ResponseEntity<String> marcas(@PathVariable String tipo) {
        return repassar(tipo, "/brands");
    }

    @GetMapping("/{tipo}/brands/{marca}/models")
    public ResponseEntity<String> modelos(@PathVariable String tipo, @PathVariable String marca) {
        return repassar(tipo, "/brands/" + marca + "/models", marca);
    }

    @GetMapping("/{tipo}/brands/{marca}/models/{modelo}/years")
    public ResponseEntity<String> anos(@PathVariable String tipo, @PathVariable String marca,
                                       @PathVariable String modelo) {
        return repassar(tipo, "/brands/" + marca + "/models/" + modelo + "/years", marca, modelo);
    }

    @GetMapping("/{tipo}/brands/{marca}/models/{modelo}/years/{ano}")
    public ResponseEntity<String> valor(@PathVariable String tipo, @PathVariable String marca,
                                        @PathVariable String modelo, @PathVariable String ano) {
        return repassar(tipo, "/brands/" + marca + "/models/" + modelo + "/years/" + ano, marca, modelo, ano);
    }

    private ResponseEntity<String> repassar(String tipo, String caminho, String... codigos) {
        if (!TIPOS.contains(tipo)) return erro(HttpStatus.BAD_REQUEST, "Tipo de veículo inválido");
        for (String codigo : codigos) {
            if (!CODIGO.matcher(codigo).matches()) return erro(HttpStatus.BAD_REQUEST, "Código inválido");
        }

        HttpRequest.Builder request = HttpRequest.newBuilder()
                .uri(URI.create(baseUrl + "/" + tipo + caminho))
                .timeout(Duration.ofSeconds(20))
                .GET();
        if (token != null && !token.isBlank()) request.header("X-Subscription-Token", token);

        try {
            HttpResponse<String> resposta = client.send(request.build(), HttpResponse.BodyHandlers.ofString());
            return ResponseEntity.status(resposta.statusCode())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(resposta.body());
        } catch (IOException e) {
            return erro(HttpStatus.BAD_GATEWAY, "Falha ao consultar a API FIPE");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return erro(HttpStatus.BAD_GATEWAY, "Consulta interrompida");
        }
    }

    private ResponseEntity<String> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status)
                .contentType(MediaType.APPLICATION_JSON)
                .body("{\"error\":\"" + mensagem + "\"}");
    }
}
