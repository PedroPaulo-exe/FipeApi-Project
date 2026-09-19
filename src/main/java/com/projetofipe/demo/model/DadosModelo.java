package com.projetofipe.demo.model;

import com.fasterxml.jackson.annotation.JsonAlias;

public record DadosModelo(@JsonAlias("codigo") String codigoModelo,
                          @JsonAlias("nome") String nomeModelo) {
}
