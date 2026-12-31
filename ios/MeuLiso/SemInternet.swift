import SwiftUI

/// Registro do diário feito sem internet. Vai para a conta quando a página abrir de novo (src/lib/nativo.ts).
struct DiaOffline: Codable {
    let data: String // AAAA-MM-DD
    let frizz: Int
    let brilho: Int
    let maciez: Int
    var comoDicionario: [String: Any] { ["data": data, "frizz": frizz, "brilho": brilho, "maciez": maciez] }
}

/// O que fica no aparelho para a tela sem internet: os próximos lembretes e o diário ainda não enviado.
/// Arquivos protegidos pela senha do iPhone e fora do backup; apagados ao sair ou excluir a conta.
enum Guardado {
    private static func arquivo(_ nome: String) -> URL? {
        guard let p = try? FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true) else { return nil }
        var u = p.appendingPathComponent(nome)
        var r = URLResourceValues(); r.isExcludedFromBackup = true; try? u.setResourceValues(r)
        return u
    }
    private static func grava<T: Encodable>(_ v: T, _ nome: String) {
        guard let a = arquivo(nome), let d = try? JSONEncoder().encode(v) else { return }
        try? d.write(to: a, options: [.atomic, .completeFileProtection])
    }
    private static func le<T: Decodable>(_ t: T.Type, _ nome: String) -> T? {
        guard let a = arquivo(nome), let d = try? Data(contentsOf: a) else { return nil }
        return try? JSONDecoder().decode(t, from: d)
    }
    private static func apaga(_ nome: String) { if let a = arquivo(nome) { try? FileManager.default.removeItem(at: a) } }

    static func guardaAgenda(_ l: [Lembrete]) { grava(l, "agenda.json") }
    static func agenda() -> [Lembrete] { le([Lembrete].self, "agenda.json") ?? [] }

    static func diarioPendente() -> [DiaOffline] { le([DiaOffline].self, "diario.json") ?? [] }
    static func guardaDia(_ d: DiaOffline) { grava(diarioPendente().filter { $0.data != d.data } + [d], "diario.json") }
    static func esqueceDiario() { apaga("diario.json") }

    static func apagaTudo() { apaga("agenda.json"); apaga("diario.json") }

    @MainActor static func tela(_ tentar: @escaping () -> Void) -> UIViewController {
        let c = UIHostingController(rootView: SemInternet(tentar: tentar))
        c.overrideUserInterfaceStyle = .light // tela clara, nas cores da marca, mesmo com o iPhone no modo escuro
        c.view.backgroundColor = UIColor(named: "Fundo")
        return c
    }
}

typealias SemInternet = TelaSemInternet
extension TelaSemInternet {
    @MainActor static func tela(_ tentar: @escaping () -> Void) -> UIViewController { Guardado.tela(tentar) }
}

private enum Cor {
    static let ouro = Color(red: 0.776, green: 0.647, blue: 0.416)       // #C6A56A
    static let areia = Color(red: 0.910, green: 0.851, blue: 0.725)      // #E8D9B9
    static let texto = Color(red: 0.180, green: 0.149, blue: 0.118)      // #2E261E
    static let suave = Color(red: 0.459, green: 0.400, blue: 0.325)      // #756653
    static let cartao = Color(red: 0.953, green: 0.933, blue: 0.898)     // #F3EEE5
}

/// Tela sem internet: os próximos cuidados do cronograma e o diário de hoje, que fica guardado até a internet voltar.
struct TelaSemInternet: View {
    let tentar: () -> Void
    @State private var notas: [String: Int] = [:]
    @State private var guardado = false
    private let cuidados = Guardado.agenda().filter { $0.id.hasPrefix("cronograma-") }.prefix(6)
    private static let hoje: String = { let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd"; return f.string(from: Date()) }()
    private static let dia: DateFormatter = { let f = DateFormatter(); f.locale = Locale(identifier: "pt_BR"); f.dateFormat = "EEEE, d 'de' MMM"; return f }()
    private static let metricas: [(id: String, nome: String, rotulos: [String])] = [
        ("frizz", "Frizz", ["Quase nada", "Pouco", "Médio", "Bastante", "Muito"]),
        ("brilho", "Brilho", ["Opaco", "Pouco", "Médio", "Bom", "Muito"]),
        ("maciez", "Maciez", ["Áspero", "Pouco", "Médio", "Macio", "Muito"]),
    ]

    /// "sábado, 2 de jan." → "Sábado, 2 de jan." (só a primeira letra)
    private static func maiuscula(_ t: String) -> String { t.prefix(1).uppercased() + t.dropFirst() }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 22) {
                VStack(alignment: .leading, spacing: 8) {
                    Image("Logo").resizable().scaledToFit().frame(height: 56).accessibilityHidden(true)
                    Text("Sem internet agora").font(.largeTitle.bold()).foregroundStyle(Cor.texto)
                    Text("Seu cronograma e o diário continuam aqui. Quando a internet voltar, tudo vai para a sua conta.")
                        .font(.body).foregroundStyle(Cor.suave)
                }
                .padding(.top, 24)

                VStack(alignment: .leading, spacing: 12) {
                    Text("Próximos cuidados").font(.title3.bold()).foregroundStyle(Cor.texto)
                    if cuidados.isEmpty {
                        Text("Os próximos cuidados aparecem aqui depois que você abrir o cronograma com internet e ligar os lembretes.")
                            .font(.subheadline).foregroundStyle(Cor.suave)
                    }
                    ForEach(Array(cuidados), id: \.id) { l in
                        HStack(alignment: .top, spacing: 12) {
                            Circle().fill(Cor.ouro).frame(width: 10, height: 10).padding(.top, 6)
                            VStack(alignment: .leading, spacing: 2) {
                                Text(l.data.map { Self.maiuscula(Self.dia.string(from: $0)) } ?? "").font(.caption.weight(.semibold)).foregroundStyle(Cor.suave)
                                Text(Self.maiuscula(l.titulo.replacingOccurrences(of: "Hoje é dia de ", with: ""))).font(.headline).foregroundStyle(Cor.texto)
                                Text(l.texto.replacingOccurrences(of: " Toque para ver o passo a passo.", with: "")).font(.subheadline).foregroundStyle(Cor.suave)
                            }
                        }
                        .accessibilityElement(children: .combine)
                    }
                }
                .padding(18).frame(maxWidth: .infinity, alignment: .leading)
                .background(Cor.cartao, in: RoundedRectangle(cornerRadius: 22, style: .continuous))

                VStack(alignment: .leading, spacing: 16) {
                    Text("Diário de hoje").font(.title3.bold()).foregroundStyle(Cor.texto)
                    ForEach(Self.metricas, id: \.id) { m in
                        VStack(alignment: .leading, spacing: 8) {
                            HStack {
                                Text(m.nome).font(.subheadline.weight(.semibold)).foregroundStyle(Cor.texto)
                                Spacer()
                                Text(notas[m.id].map { m.rotulos[$0 - 1] } ?? "").font(.caption).foregroundStyle(Cor.suave)
                            }
                            HStack(spacing: 8) {
                                ForEach(1...5, id: \.self) { n in
                                    let sel = notas[m.id] == n
                                    Button { notas[m.id] = n; guardado = false } label: {
                                        Text("\(n)").font(.headline).frame(maxWidth: .infinity, minHeight: 44)
                                            .foregroundStyle(sel ? Cor.texto : Cor.suave)
                                            .background(sel ? Cor.ouro : Color.white.opacity(0.9), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                                            .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(sel ? Cor.ouro : Cor.areia, lineWidth: 1))
                                    }
                                    .accessibilityLabel("\(m.nome) \(n), \(m.rotulos[n - 1])")
                                }
                            }
                        }
                    }
                    Button {
                        guard let f = notas["frizz"], let b = notas["brilho"], let c = notas["maciez"] else { return }
                        Guardado.guardaDia(DiaOffline(data: Self.hoje, frizz: f, brilho: b, maciez: c))
                        withAnimation(.easeOut(duration: 0.4)) { guardado = true }
                    } label: {
                        Text(guardado ? "Guardado no aparelho" : "Guardar o dia").font(.headline).frame(maxWidth: .infinity, minHeight: 50)
                            .foregroundStyle(Cor.texto).background(Cor.ouro.opacity(notas.count == 3 ? 1 : 0.45), in: Capsule())
                    }
                    .disabled(notas.count < 3)
                    if guardado {
                        Text("Vai para o seu diário assim que a internet voltar.").font(.footnote).foregroundStyle(Cor.suave)
                    }
                }
                .padding(18).frame(maxWidth: .infinity, alignment: .leading)
                .background(Cor.cartao, in: RoundedRectangle(cornerRadius: 22, style: .continuous))

                Button(action: tentar) {
                    Text("Tentar de novo").font(.headline).frame(maxWidth: .infinity, minHeight: 50)
                        .foregroundStyle(Cor.texto).overlay(Capsule().stroke(Cor.ouro, lineWidth: 1.5))
                }
                .padding(.bottom, 24)
            }
            .padding(.horizontal, 20)
        }
        .background(Color("Fundo").ignoresSafeArea())
        .onAppear {
            if let d = Guardado.diarioPendente().first(where: { $0.data == Self.hoje }) {
                notas = ["frizz": d.frizz, "brilho": d.brilho, "maciez": d.maciez]; guardado = true
            }
        }
    }
}
