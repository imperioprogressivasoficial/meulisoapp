import UIKit
import WebKit

// Recebe os pedidos da página (app-clientes/src/lib/nativo.ts). Só atende a página principal do nosso endereço.
final class Ponte: NSObject, WKScriptMessageHandlerWithReply {
    @MainActor
    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) async -> (Any?, String?) {
        guard m.frameInfo.isMainFrame, Endereco.eNosso(m.frameInfo.request.url),
              let d = m.body as? [String: Any], let acao = d["acao"] as? String else { return (nil, "Pedido recusado.") }
        switch acao {
        case "estadoAvisos":
            return (await Lembretes.estado(), nil)
        case "ativarAvisos":
            return (await Lembretes.ativa(), nil)
        case "abrirAjustes":
            if let u = URL(string: UIApplication.openNotificationSettingsURLString) { await UIApplication.shared.open(u) }
            return (true, nil)
        case "agendarAvisos":
            let lista = (d["avisos"] as? [[String: Any]] ?? []).compactMap(Lembrete.init)
            return (await Lembretes.agenda(lista), nil)
        case "avisoTeste":
            return (await Lembretes.teste(), nil)
        case "compartilharArquivo":
            guard let nome = d["nome"] as? String, let conteudo = d["conteudo"] as? String else { return (nil, "Arquivo inválido.") }
            let dados = (d["base64"] as? Bool ?? false) ? Data(base64Encoded: conteudo) : conteudo.data(using: .utf8)
            guard let dados, dados.count < 30_000_000 else { return (nil, "Arquivo inválido.") }
            let pasta = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
            try? FileManager.default.createDirectory(at: pasta, withIntermediateDirectories: true)
            let limpo = nome.replacingOccurrences(of: "/", with: "-").prefix(80)
            let arquivo = pasta.appendingPathComponent(limpo.isEmpty ? "meu-liso" : String(limpo))
            guard (try? dados.write(to: arquivo, options: .completeFileProtection)) != nil, let n = Navegador.atual else { return (false, nil) }
            _ = await n.compartilha([arquivo], apagarDepois: pasta)
            return (true, nil)
        case "compartilharTexto":
            guard let n = Navegador.atual else { return (false, nil) }
            var itens: [Any] = [d["texto"] as? String ?? ""]
            if let s = d["url"] as? String, let u = URL(string: s), u.scheme == "https" { itens.append(u) }
            _ = await n.compartilha(itens)
            return (true, nil)
        case "diarioOffline":
            return (Guardado.diarioPendente().map(\.comoDicionario), nil)
        case "diarioEntregue":
            Guardado.esqueceDiario()
            return (true, nil)
        case "esquecer":
            await Lembretes.apagaTodos()
            Guardado.apagaTudo()
            return (true, nil)
        default:
            return (nil, "Pedido desconhecido.")
        }
    }
}
