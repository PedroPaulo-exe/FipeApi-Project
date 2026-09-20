package com.projetofipe.demo.model;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record DadosValores (@JsonAlias("Valor") String valorCarro,
                            @JsonAlias("Marca") String marcaCarro,
                            @JsonAlias("Modelo") String modeloCarro,
                            @JsonAlias("AnoModelo") String anomodeloCarro,
                            @JsonAlias("Combustivel") String combustivelCarro){

}
