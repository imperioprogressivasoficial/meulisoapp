import Foundation
import UserNotifications

/// Um lembrete que a página pediu (mesmos textos e horários dos lembretes do servidor).
struct Lembrete: Codable {
    let id: String
    let quando: String // AAAA-MM-DDTHH:MM, hora do iPhone
    let titulo: String
    let texto: String
    let rota: String

    init?(_ d: [String: Any]) {
        guard let id = d["id"] as? String, id.range(of: "^[a-z0-9-]{1,40}$", options: .regularExpression) != nil,
              let quando = d["quando"] as? String, Lembrete.componentes(quando) != nil,
              let titulo = d["titulo"] as? String, !titulo.isEmpty, titulo.count <= 80,
              let texto = d["texto"] as? String, texto.count <= 200,
              let rota = d["rota"] as? String, Navegador.rotaValida(rota) != nil else { return nil }
        self.id = id
        self.quando = quando
        self.titulo = titulo
        self.texto = texto
        self.rota = rota
    }
    static func componentes(_ q: String) -> DateComponents? {
        let p = q.split(whereSeparator: { $0 == "-" || $0 == "T" || $0 == ":" }).compactMap { Int($0) }
        guard p.count == 5, (1...12).contains(p[1]), (1...31).contains(p[2]), (0...23).contains(p[3]), (0...59).contains(p[4]) else { return nil }
        return DateComponents(year: p[0], month: p[1], day: p[2], hour: p[3], minute: p[4])
    }
    var data: Date? { Lembrete.componentes(quando).flatMap { Calendar.current.date(from: $0) } }
}

/// Lembretes do cronograma, do diário, da foto, da leitura e das dicas, agendados no próprio iPhone:
/// chegam com o app fechado e sem internet, sem passar por nenhum servidor de avisos.
enum Lembretes {
    private static let prefixo = "meuliso-"
    private static var central: UNUserNotificationCenter { .current() }

    static func estado() async -> String {
        switch await central.notificationSettings().authorizationStatus {
        case .notDetermined: return "perguntar"
        case .denied: return "negado"
        default: return "ligado"
        }
    }
    /// Mostra a pergunta do iPhone (só na primeira vez). Devolve se pode avisar.
    static func ativa() async -> Bool {
        if await estado() == "negado" { return false }
        return (try? await central.requestAuthorization(options: [.alert, .sound, .badge])) ?? false
    }
    /// Troca os lembretes agendados por estes. A lista também fica guardada para a tela sem internet.
    static func agenda(_ lista: [Lembrete]) async -> Int {
        let agora = Date()
        let futuros = lista.filter { ($0.data ?? .distantPast) > agora }.sorted { $0.quando < $1.quando }.prefix(60)
        Guardado.guardaAgenda(Array(futuros))
        if await estado() != "ligado" { NSLog("MEULISO lembretes: %d guardados, avisos ainda não permitidos", futuros.count) }
        let antigos = await central.pendingNotificationRequests().map(\.identifier).filter { $0.hasPrefix(prefixo) }
        central.removePendingNotificationRequests(withIdentifiers: antigos)
        guard await estado() == "ligado" else { return 0 }
        var n = 0
        for l in futuros {
            guard let c = Lembrete.componentes(l.quando) else { continue }
            let conteudo = UNMutableNotificationContent()
            conteudo.title = l.titulo
            conteudo.body = l.texto
            conteudo.sound = .default
            conteudo.threadIdentifier = String(l.id.prefix(while: { $0 != "-" }))
            conteudo.userInfo = ["rota": l.rota]
            let pedido = UNNotificationRequest(identifier: prefixo + l.id, content: conteudo, trigger: UNCalendarNotificationTrigger(dateMatching: c, repeats: false))
            if (try? await central.add(pedido)) != nil { n += 1 }
        }
        NSLog("MEULISO lembretes: %d guardados, %d agendados", futuros.count, n)
        return n
    }
    /// Aviso de teste em 5 segundos.
    static func teste() async -> Bool {
        guard await estado() == "ligado" else { return false }
        let conteudo = UNMutableNotificationContent()
        conteudo.title = "Hoje é dia de hidratação"
        conteudo.body = "15 a 20 min de pausa. Toque para ver o passo a passo."
        conteudo.sound = .default
        conteudo.userInfo = ["rota": "/cuidados/H"]
        let pedido = UNNotificationRequest(identifier: prefixo + "teste", content: conteudo, trigger: UNTimeIntervalNotificationTrigger(timeInterval: 5, repeats: false))
        return (try? await central.add(pedido)) != nil
    }
    /// Ao sair ou excluir a conta.
    static func apagaTodos() async {
        let nossos = await central.pendingNotificationRequests().map(\.identifier).filter { $0.hasPrefix(prefixo) }
        central.removePendingNotificationRequests(withIdentifiers: nossos)
        central.removeAllDeliveredNotifications()
    }
}
