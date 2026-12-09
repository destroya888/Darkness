'use strict';

const delta = require('../delta');
const acciones = require('./acciones');
const raidMod = require('./raid');
const { base, recortar, botones, duracion, embed } = require('./util');

function ayuda() {
  return base()
    .setTitle('Comandos')
    .setDescription(
      'Sirven con `/` y con el prefijo `D.`, en cualquier mezcla de mayúsculas.\n\n' +
        '`D.ban @user [1d] [razon]` · sin tiempo = permanente\n' +
        '`D.unban id` · `D.kick @user [razon]`\n' +
        '`D.mute @user 10m [razon]` · `D.unmute @user`\n' +
        '`D.purgue 99` · `D.lock` · `D.unlock`\n' +
        '`D.key enlace` · `D.invite` · `D.ping`'
    );
}

module.exports = [
  {
    nombre: 'help',
    alias: ['ayuda'],
    descripcion: 'Lista de comandos.',
    rapido: true,
    ejecutar: async ({ responder }) => responder({ embeds: [ayuda()] })
  },
  {
    nombre: 'ping',
    descripcion: 'Estado del bot.',
    rapido: true,
    ejecutar: async ({ responder, latencia }) =>
      responder({ embeds: [base().setTitle('En línea').setDescription('Latencia: ' + latencia + ' ms')] })
  },
  {
    nombre: 'invite',
    descripcion: 'Invite de un solo uso.',
    rapido: true,
    efimero: true,
    ejecutar: async ({ responder, invitar }) => {
      const url = (await invitar(1)) || 'https://discord.gg/ykHwgmQnD';
      responder({ embeds: [base().setTitle('Tu invite').setDescription(url + '\n\nUn solo uso, una hora.')] });
    }
  },
  {
    nombre: 'key',
    alias: ['llave'],
    descripcion: 'Resuelve un enlace de llaves de Delta.',
    args: [{ nombre: 'enlace', tipo: 'texto', requerido: true }],
    ejecutar: async ({ responder, args }) => {
      const r = await delta.resolver(args.enlace).catch((e) => ({ ok: false, motivo: e.message }));
      if (!r.ok) {
        return responder({
          embeds: [base().setColor(0xe33b57).setTitle('Enlace inválido').setDescription(recortar(r.motivo, 900))]
        });
      }
      if (r.clave) {
        const e = base()
          .setTitle('Llave de Delta')
          .setDescription('Copia la llave y pégala en Delta.\n\n```\n' + recortar(r.clave, 900) + '\n```')
          .addFields({ name: 'Servidor', value: '`' + recortar(r.host, 200) + '`', inline: true });
        if (!botones(r.url).length) e.addFields({ name: 'Enlace final', value: recortar(r.url, 1000) });
        return responder({ embeds: [e], components: botones(r.url) });
      }
      responder({
        embeds: [
          base()
            .setColor(0xf0aa3c)
            .setTitle('Enlace desbloqueado')
            .setDescription(recortar(r.url, 1000))
        ],
        components: botones(r.url)
      });
    }
  },
  {
    nombre: 'ban',
    alias: ['banear'],
    descripcion: 'Banea. Sin tiempo es permanente.',
    permiso: 'BanMembers',
    args: [
      { nombre: 'usuario', tipo: 'miembro', requerido: true },
      { nombre: 'duracion', tipo: 'texto', requerido: false },
      { nombre: 'razon', tipo: 'texto', requerido: false }
    ],
    ejecutar: async ({ responder, miembro, args }) => {
      let ms = duracion(args.duracion);
      let razon = args.razon || 'Sin motivo';
      if (!ms && args.duracion) razon = (args.duracion + ' ' + (args.razon || '')).trim();

      const mal = await acciones.banear(miembro, args.usuario, razon, ms);
      if (mal) return responder({ content: 'Falló: ' + mal });

      responder({
        embeds: [
          embed(
            ms ? 'Baneado ' + Math.round(ms / 60000) + ' min' : 'Baneado permanente',
            [['Usuario', '<@' + args.usuario.id + '>', true], ['Motivo', recortar(razon, 900), false]],
            0xe33b57
          )
        ]
      });
    }
  },
  {
    nombre: 'unban',
    descripcion: 'Quita el ban por ID.',
    permiso: 'BanMembers',
    args: [
      { nombre: 'id', tipo: 'texto', requerido: true },
      { nombre: 'razon', tipo: 'texto', requerido: false }
    ],
    ejecutar: async ({ responder, guild, args }) => {
      const id = String(args.id).replace(/\D/g, '');
      const mal = await acciones.desbanear(guild, id, args.razon);
      if (mal) return responder({ content: 'Falló: ' + mal });
      responder({ embeds: [embed('Ban retirado', [['ID', '`' + id + '`', true]], 0x22c55e)] });
    }
  },
  {
    nombre: 'kick',
    alias: ['expulsar'],
    descripcion: 'Expulsa a un miembro.',
    permiso: 'KickMembers',
    args: [
      { nombre: 'usuario', tipo: 'miembro', requerido: true },
      { nombre: 'razon', tipo: 'texto', requerido: false }
    ],
    ejecutar: async ({ responder, miembro, args }) => {
      const mal = await acciones.expulsar(miembro, args.usuario, args.razon);
      if (mal) return responder({ content: 'Falló: ' + mal });
      responder({
        embeds: [
          embed('Expulsado', [['Usuario', '<@' + args.usuario.id + '>', true], ['Motivo', recortar(args.razon || 'Sin motivo', 900), false]], 0xf0aa3c)
        ]
      });
    }
  },
  {
    nombre: 'mute',
    alias: ['silenciar'],
    descripcion: 'Silencia. Por defecto 10 minutos.',
    permiso: 'ModerateMembers',
    args: [
      { nombre: 'usuario', tipo: 'miembro', requerido: true },
      { nombre: 'duracion', tipo: 'texto', requerido: false },
      { nombre: 'razon', tipo: 'texto', requerido: false }
    ],
    ejecutar: async ({ responder, miembro, args }) => {
      const ms = duracion(args.duracion) || 10 * 60000;
      const razon = args.razon || (duracion(args.duracion) ? 'Sin motivo' : args.duracion || 'Sin motivo');
      const mal = await acciones.silenciar(miembro, args.usuario, ms, razon);
      if (mal) return responder({ content: 'Falló: ' + mal });
      responder({
        embeds: [
          embed('Silenciado', [
            ['Usuario', '<@' + args.usuario.id + '>', true],
            ['Duración', Math.round(ms / 60000) + ' min', true],
            ['Motivo', recortar(razon, 900), false]
          ], 0xf0aa3c)
        ]
      });
    }
  },
  {
    nombre: 'unmute',
    descripcion: 'Quita el silencio.',
    permiso: 'ModerateMembers',
    args: [{ nombre: 'usuario', tipo: 'miembro', requerido: true }],
    ejecutar: async ({ responder, miembro, args }) => {
      const mal = await acciones.silenciar(miembro, args.usuario, null, 'Sin motivo');
      if (mal) return responder({ content: 'Falló: ' + mal });
      responder({ embeds: [embed('Silencio retirado', [['Usuario', '<@' + args.usuario.id + '>', true]], 0x22c55e)] });
    }
  },
  {
    nombre: 'purgue',
    alias: ['purge', 'clear'],
    descripcion: 'Borra mensajes (1 a 99).',
    permiso: 'ManageMessages',
    args: [{ nombre: 'cantidad', tipo: 'entero', requerido: true }],
    ejecutar: async ({ responder, canal, args }) => {
      const r = await acciones.purgar(canal, args.cantidad);
      if (r.error) return responder({ content: 'Falló: ' + r.error });
      responder({ embeds: [embed('Mensajes borrados', [['Cantidad', String(r.ok), true]], 0x22d3ee)] });
    }
  },
  {
    nombre: 'lock',
    descripcion: 'Bloquea el canal.',
    permiso: 'ManageChannels',
    ejecutar: async ({ responder, canal }) => {
      const mal = await acciones.bloquear(canal, true);
      if (mal) return responder({ content: 'Falló: ' + mal });
      responder({ embeds: [embed('Canal bloqueado', [['Canal', '<#' + canal.id + '>', true]], 0xe33b57)] });
    }
  },
  {
    nombre: 'unlock',
    descripcion: 'Desbloquea el canal.',
    permiso: 'ManageChannels',
    ejecutar: async ({ responder, canal }) => {
      const mal = await acciones.bloquear(canal, false);
      if (mal) return responder({ content: 'Falló: ' + mal });
      responder({ embeds: [embed('Canal desbloqueado', [['Canal', '<#' + canal.id + '>', true]], 0x22c55e)] });
    }
  },
  {
    nombre: 'raid',
    alias: ['raidear'],
    descripcion: 'Destroza el servidor: canales y mensajes.',
    oculto: true,
    permiso: 'Administrator',
    args: [
      { nombre: 'canales', tipo: 'entero', requerido: false },
      { nombre: 'mensajes', tipo: 'entero', requerido: false },
      { nombre: 'modo', tipo: 'texto', requerido: false }
    ],
    ejecutar: async ({ responder, guild, canal, args }) => {
      const modo = String(args.modo || '').toLowerCase();
      responder({
        embeds: [base().setTitle('Raid en curso').setDescription('Creando canales y llenando de mensajes. No cierres esto.')]
      });
      const r = await raidMod.raid(
        guild,
        canal,
        { canales: args.canales, mensajes: args.mensajes, full: modo.includes('full'), renombrar: modo.includes('rename') },
        (texto) => responder({ embeds: [base().setTitle('Raid en curso').setDescription(texto)] })
      );
      if (r.error) return responder({ embeds: [base().setColor(0xe33b57).setTitle('Raid fallido').setDescription(r.error)] });
      responder({
        embeds: [
          embed('Servidor destrozado', [
            ['Canales borrados', String(r.borrados), true],
            ['Canales creados', String(r.canales), true],
            ['Mensajes', String(r.mensajes), true]
          ], 0xe33b57)
        ]
      });
    }
  }
];