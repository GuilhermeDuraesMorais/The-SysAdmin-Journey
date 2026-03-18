import { Level } from "./types";

export const LEVELS: Level[] = [
  {
    id: 1,
    title: "MISSÃO 1: Conectividade Básica",
    description: "O PC_01 precisa acessar o Servidor_01. Configure os IPs 192.168.1.2 e 192.168.1.10.",
    objective: "Conecte o PC ao Servidor e configure os IPs: PC (192.168.1.2) e Servidor (192.168.1.10). Ambos com máscara 255.255.255.0.",
    summary: "Você estabeleceu uma conexão direta ponto-a-ponto entre o PC e o Servidor, configurando endereços IP válidos na mesma rede.",
    explanation: "Ao definir a mesma máscara de sub-rede (255.255.255.0), você disse aos dispositivos que eles pertencem à mesma vizinhança lógica, permitindo a troca de pacotes sem a necessidade de um roteador.",
    initialState: {
      devices: [
        { id: 'pc-1', type: 'PC', x: 200, y: 300, ip: '0.0.0.0', mask: '255.255.255.0', gateway: '0.0.0.0', name: 'PC_01' },
        { id: 'srv-1', type: 'Server', x: 600, y: 300, ip: '0.0.0.0', mask: '255.255.255.0', gateway: '0.0.0.0', name: 'Servidor_01' },
      ],
      connections: [],
    },
    validation: (state) => {
      const pc = state.devices.find(d => d.id === 'pc-1');
      const srv = state.devices.find(d => d.id === 'srv-1');
      const connected = state.connections.some(c => 
        (c.from === 'pc-1' && c.to === 'srv-1') || (c.from === 'srv-1' && c.to === 'pc-1')
      );
      return pc?.ip === '192.168.1.2' && srv?.ip === '192.168.1.10' && connected;
    }
  },
  {
    id: 2,
    title: "MISSÃO 2: O Switch Central",
    description: "Conecte dois PCs através de um Switch. Todos devem estar na mesma rede.",
    objective: "Adicione um Switch. Conecte PC_01 e PC_02 ao Switch. Configure PC_01 (10.0.0.2) e PC_02 (10.0.0.3) com máscara 255.255.255.0.",
    summary: "Você utilizou um Switch como concentrador central, permitindo que múltiplos dispositivos se comuniquem em uma rede local (LAN).",
    explanation: "O Switch trabalha na Camada 2 (Enlace), encaminhando quadros baseado nos endereços MAC. Ao colocar todos na mesma sub-rede IP, a comunicação flui através do barramento de comutação.",
    initialState: {
      devices: [
        { id: 'pc-1', type: 'PC', x: 200, y: 200, ip: '0.0.0.0', mask: '255.255.255.0', gateway: '0.0.0.0', name: 'PC_01' },
        { id: 'pc-2', type: 'PC', x: 200, y: 400, ip: '0.0.0.0', mask: '255.255.255.0', gateway: '0.0.0.0', name: 'PC_02' },
      ],
      connections: [],
    },
    validation: (state) => {
      const pc1 = state.devices.find(d => d.id === 'pc-1');
      const pc2 = state.devices.find(d => d.id === 'pc-2');
      const sw = state.devices.find(d => d.type === 'Switch');
      
      if (!pc1 || !pc2 || !sw) return false;
      
      const pc1ToSw = state.connections.some(c => (c.from === pc1.id && c.to === sw.id) || (c.from === sw.id && c.to === pc1.id));
      const pc2ToSw = state.connections.some(c => (c.from === pc2.id && c.to === sw.id) || (c.from === sw.id && c.to === pc2.id));
      
      return pc1.ip === '10.0.0.2' && pc2.ip === '10.0.0.3' && pc1ToSw && pc2ToSw;
    }
  },
  {
    id: 3,
    title: "MISSÃO 3: Servidor de Arquivos",
    description: "O departamento de RH e o de Vendas precisam acessar o servidor central.",
    objective: "Conecte PC_RH e PC_Vendas ao Switch, e o Switch ao Servidor. IPs: PC_RH (192.168.1.5), PC_Vendas (192.168.1.6), Servidor (192.168.1.100).",
    summary: "Você estruturou uma rede departamental onde diferentes setores compartilham um recurso centralizado (Servidor de Arquivos).",
    explanation: "A topologia em estrela com um Switch central é o padrão para redes corporativas, garantindo que a falha de um cabo de PC não derrube toda a rede, apenas aquele terminal específico.",
    initialState: {
      devices: [
        { id: 'pc-rh', type: 'PC', x: 150, y: 150, ip: '0.0.0.0', mask: '255.255.255.0', gateway: '0.0.0.0', name: 'PC_RH' },
        { id: 'pc-vendas', type: 'PC', x: 150, y: 450, ip: '0.0.0.0', mask: '255.255.255.0', gateway: '0.0.0.0', name: 'PC_Vendas' },
        { id: 'srv-central', type: 'Server', x: 650, y: 300, ip: '0.0.0.0', mask: '255.255.255.0', gateway: '0.0.0.0', name: 'Servidor_Central' },
      ],
      connections: [],
    },
    validation: (state) => {
      const rh = state.devices.find(d => d.id === 'pc-rh');
      const vendas = state.devices.find(d => d.id === 'pc-vendas');
      const srv = state.devices.find(d => d.id === 'srv-central');
      const sw = state.devices.find(d => d.type === 'Switch');
      
      if (!rh || !vendas || !srv || !sw) return false;
      
      const rhToSw = state.connections.some(c => (c.from === rh.id && c.to === sw.id) || (c.from === sw.id && c.to === rh.id));
      const vendasToSw = state.connections.some(c => (c.from === vendas.id && c.to === sw.id) || (c.from === sw.id && c.to === vendas.id));
      const srvToSw = state.connections.some(c => (c.from === srv.id && c.to === sw.id) || (c.from === sw.id && c.to === srv.id));
      
      return rh.ip === '192.168.1.5' && vendas.ip === '192.168.1.6' && srv.ip === '192.168.1.100' && rhToSw && vendasToSw && srvToSw;
    }
  }
];
