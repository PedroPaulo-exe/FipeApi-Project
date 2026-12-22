package com.projetofipe.demo.principal;
import com.projetofipe.demo.model.*;
import com.projetofipe.demo.service.ConsumoApi;
import com.projetofipe.demo.service.ConverterDados;

import java.util.List;
import java.util.Locale;
import java.util.Scanner;
import java.util.Set;
import java.util.stream.Collectors;



public class Principal {

    //Instanciando as classes importantes para utilização no código
    Scanner scan = new Scanner(System.in);
    ConsumoApi consumo = new ConsumoApi();
    ConverterDados converte = new ConverterDados();


    String endereco = "https://parallelum.com.br/fipe/api/v1/";

    public void exibeMenu(){
            //Pegando as opções de carros
            System.out.print("""
                    ****OPÇÕES****
                    1 - Carro
                    2 - Moto
                    3 - Caminhão
                    Digite o número ou o nome da opção:
                    """);
            String veiculo = null;
            while (true) {
                    String entrada = scan.nextLine().trim().toLowerCase(Locale.ROOT);

                    if (entrada.equals("1") || entrada.startsWith("car")){ veiculo = "carros"; break;}
                    if (entrada.equals("2") || entrada.startsWith("mot")){ veiculo = "motos"; break;}
                    if (entrada.equals("3") || entrada.startsWith("cami")){ veiculo = "caminhoes"; break;}

                    System.out.println("Opção inválida. Digite 1, 2, 3 ou o nome (Carro, Moto, Caminhão): ");
            }
            System.out.println("Você escolheu a opção: " + veiculo);

            //Logica de escolher a marca
            var json = consumo.obterDados(endereco + veiculo + "/marcas");
            List<DadosMarca> dadosmarcas = converte.obterLista(json, DadosMarca.class);
            List<Marca> marcas = dadosmarcas.stream()
                    .map(Marca::new)
                    .collect(Collectors.toList());

            marcas.forEach(System.out::println);

            //Logica de escolher o modelo
            int Scanmodelo = lerCodigo("Escolha o código da marca: ",
                    marcas.stream().map(Marca::getCodigo).collect(Collectors.toSet()));
            System.out.println("Você escolheu: " + Scanmodelo);

            //Tentativa de lógica falha
            var jsonModelo = consumo.obterDados(endereco + veiculo + "/marcas/" + Scanmodelo + "/modelos");


        DadosModelos dadosModelos = converte.obterDados(jsonModelo, DadosModelos.class);
        List<Modelos> modelo = dadosModelos.modelos().stream()
                .map(Modelos::new)
                .collect(Collectors.toList());
        modelo.forEach(System.out::println);

        //Logica dos Anos/Nome especifico do carro

            List<Modelos> filtroCarros;
            while (true) {
                System.out.println("Digite o nome do modelo (Ex: palio): ");
                var nomeCarro = scan.nextLine().trim().toLowerCase(Locale.ROOT);
                filtroCarros = dadosModelos.modelos().stream()
                        .filter(m -> m.nomeModelo().toLowerCase(Locale.ROOT).contains(nomeCarro))
                        .map(Modelos::new)
                        .collect(Collectors.toList());
                if (!filtroCarros.isEmpty()) break;
                System.out.println("Nenhum modelo encontrado. Tente novamente.");
            }

            filtroCarros.forEach(System.out::println);

            //Codigo especifico do carro
        var codigoCarro = lerCodigo("Digite o código do modelo: ",
                filtroCarros.stream().map(Modelos::getCodigoModelo).collect(Collectors.toSet()));
        var jsonPrecos = consumo.obterDados(endereco + veiculo + "/marcas/" + Scanmodelo + "/modelos/" + codigoCarro + "/anos");
        List<DadosAno> dadosano = converte.obterLista(jsonPrecos, DadosAno.class);
        dadosano.forEach(System.out::println);


        final String veiculoAno = veiculo;
        List<DadosValores> listaCarros = dadosano.stream()

                .map(n -> {
                 var jsonValor = consumo.obterDados(endereco + veiculoAno + "/marcas/" + Scanmodelo + "/modelos/" + codigoCarro + "/anos/" + n.codigoAno());
                 return converte.obterDados(jsonValor, DadosValores.class);
                }).collect(Collectors.toList());
        listaCarros.forEach(System.out::println);

    }

    private int lerCodigo(String mensagem, Set<Integer> validos) {
        while (true) {
            System.out.print(mensagem);
            String entrada = scan.nextLine().trim();
            try {
                int codigo = Integer.parseInt(entrada);
                if (validos.contains(codigo)) return codigo;
            } catch (NumberFormatException ignored) {
            }
            System.out.println("Código inválido. Escolha um dos códigos listados.");
        }
    }
}
