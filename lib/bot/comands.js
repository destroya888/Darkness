'use strict';

const delta = require('../delta');
const acciones = require('./acciones');
const raidMod = require('./raid');
const neko = require('./neko');
const { base, recortar, botones, boton, duracion, embed, listaComandos } = require('./util');

const DUENOS = ['gretel02019', '1430296740753313875'];

const INVITACION =
  'https://discord.com/api/oauth2/authorize?client_id=CLIENT_ID&permissions=8&scope=bot%20applications.commands';

let clientId = null;
function fijarCliente(id) {
  clientId = id;
}

function enlaceInvitacion() {
  return INVITACION.replace('CLIENT_ID', clientId || '');
}

module.exports = [
  {
    nombre: 'help',
    alias: ['ayuda', 'comandos'],
    descripcion: 'Te enseño todo lo que sé hacer.',
    rapido: true,
    ejecutar: async ({ responder, esDueno }) => {
      responder({
        embeds: [
          base('Panel de comandos')
            .setDescription(
              'Sirvo con `/` y con el prefijo `D.`, en cualquier combinación de mayúsculas.\n' +
                'Todo lo que ves abajo funciona igual en ambos formatos.\n\n' +
                listaComandos(module.exports, esDueno)
            )
            .setThumbnail(clientId ? null : null)
        ]
      });
    }
  },
  {
    nombre: 'ping',
    descripcion: 'Latencia y estado del enlace.',
    rapido: true,
    ejecutar: async ({ responder, latencia }) => {
      const estado = latencia < 120 ? 'excelente' : latencia < 300 ? 'normal' : 'flojo';
      responder({
        embeds: [
          base('En línea')
            .setDescription('Latencia **' + latencia + ' ms** · enlace ' + estado + '.\nTodo funcionando.')
        ]
      });
    }
  },
  {
    nombre: 'invite',
    descripcion: 'Te doy un pase de un solo uso al Discord.',
    rapido: true,
    efimero: true,
    ejecutar: async ({ responder, invitar }) => {
      const url = await invitar(1);
      responder({
        embeds: [
          base('Tu pase de entrada')
            .setDescription(
              url
                ? 'Aquí tienes: ' + url + '\n\n**Un solo uso y caduca en una hora.** Si lo compartes, se gasta.'
                : 'El bot está sin permiso de crear invites ahora mismo. Usa el enlace fijo del servidor.'
            )
        ]
      });
    }
  },
  {
    nombre: 'key',
    alias: ['llave'],
    descripcion: 'Le meto una patada al sistema de llaves de Delta y te devuelvo la llave.',
    args: [{ nombre: 'enlace', tipo: 'texto', requerido: true }],
    ejecutar: async ({ responder, args }) => {
      const r = await delta.resolver(args.enlace).catch((e) => ({ ok: false, motivo: e.message }));
      if (!r.ok) {
        return responder({
          embeds: [
            base('Ese enlace no me cuadra')
              .setColor(0xe33b57)
              .setDescription(recortar(r.motivo, 900) || 'Revisa que sea el enlace del sistema de llaves de Delta.')
          ]
        });
      }
      if (r.clave) {
        const e = base('Llave lista')
          .setDescription('Cópiala y pégala en Delta. Se gasta en un solo uso, así que no la compartas.\n\n```\n' + recortar(r.clave, 900) + '\n```')
          .addFields({ name: 'Servidor', value: '`' + recortar(r.host, 200) + '`', inline: true });
        if (!botones(r.url).length) e.addFields({ name: 'Enlace final', value: recortar(r.url, 1000) });
        return responder({ embeds: [e], components: botones(r.url) });
      }
      responder({
        embeds: [
          base('Enlace desbloqueado')
            .setColor(0xf0aa3c)
            .setDescription('No logré sacar la llave, pero el enlace ya está limpio. Ábrelo y la ves ahí:\n' + recortar(r.url, 1000))
        ],
        components: botones(r.url)
      });
    }
  },
  {
    nombre: 'ban',
    alias: ['banear'],
    descripcion: 'Lo saco del servidor. Con tiempo es temporal, sin tiempo es para siempre.',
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
      if (mal) return responder({ embeds: [base('No pude banearlo').setColor(0xe33b57).setDescription(mal)] });

      responder({
        embeds: [
          embed(
            ms ? 'Ban temporal aplicado' : 'Ban permanente aplicado',
            [
              ['Usuario', '<@' + args.usuario.id + '>', true],
              ['Duración', ms ? Math.round(ms / 60000) + ' min' : 'Permanente', true],
              ['Motivo', recortar(razon, 900), false]
            ],
            0xe33b57
          )
        ]
      });
    }
  },
  {
    nombre: 'unban',
    descripcion: 'Le devuelvo la entrada por ID.',
    permiso: 'BanMembers',
    args: [
      { nombre: 'id', tipo: 'texto', requerido: true },
      { nombre: 'razon', tipo: 'texto', requerido: false }
    ],
    ejecutar: async ({ responder, guild, args }) => {
      const id = String(args.id).replace(/\D/g, '');
      const mal = await acciones.desbanear(guild, id, args.razon);
      if (mal) return responder({ embeds: [base('No pude desbanearlo').setColor(0xe33b57).setDescription(mal)] });
      responder({
        embeds: [embed('Ban retirado', [['ID', '`' + id + '`', true], ['Razón', recortar(args.razon || 'Sin motivo', 900), false]], 0x22c55e)]
      });
    }
  },
  {
    nombre: 'kick',
    alias: ['expulsar'],
    descripcion: 'Lo expulso sin banearlo.',
    permiso: 'KickMembers',
    args: [
      { nombre: 'usuario', tipo: 'miembro', requerido: true },
      { nombre: 'razon', tipo: 'texto', requerido: false }
    ],
    ejecutar: async ({ responder, miembro, args }) => {
      const mal = await acciones.expulsar(miembro, args.usuario, args.razon);
      if (mal) return responder({ embeds: [base('No pude expulsarlo').setColor(0xe33b57).setDescription(mal)] });
      responder({
        embeds: [
          embed('Expulsado', [
            ['Usuario', '<@' + args.usuario.id + '>', true],
            ['Motivo', recortar(args.razon || 'Sin motivo', 900), false]
          ], 0xf0aa3c)
        ]
      });
    }
  },
  {
    nombre: 'mute',
    alias: ['silenciar'],
    descripcion: 'Lo callo. Por defecto diez minutos.',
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
      if (mal) return responder({ embeds: [base('No pude silenciarlo').setColor(0xe33b57).setDescription(mal)] });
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
    descripcion: 'Le devuelvo la voz.',
    permiso: 'ModerateMembers',
    args: [{ nombre: 'usuario', tipo: 'miembro', requerido: true }],
    ejecutar: async ({ responder, miembro, args }) => {
      const mal = await acciones.silenciar(miembro, args.usuario, null, 'Sin motivo');
      if (mal) return responder({ embeds: [base('No pude quitarle el silencio').setColor(0xe33b57).setDescription(mal)] });
      responder({ embeds: [embed('Voz devuelta', [['Usuario', '<@' + args.usuario.id + '>', true]], 0x22c55e)] });
    }
  },
  {
    nombre: 'purgue',
    alias: ['purge', 'clear', 'limpiar'],
    descripcion: 'Barro mensajes. De 1 a 99.',
    permiso: 'ManageMessages',
    args: [{ nombre: 'cantidad', tipo: 'entero', requerido: true }],
    ejecutar: async ({ responder, canal, args }) => {
      const r = await acciones.purgar(canal, args.cantidad);
      if (r.error) return responder({ embeds: [base('No pude barrer').setColor(0xe33b57).setDescription(r.error)] });
      responder({
        embeds: [embed('Barrido hecho', [['Mensajes', String(r.ok), true], ['Canal', '<#' + canal.id + '>', true]], 0x22d3ee)]
      });
    }
  },
  {
    nombre: 'lock',
    descripcion: 'Cierro el canal para todos.',
    permiso: 'ManageChannels',
    ejecutar: async ({ responder, canal }) => {
      const mal = await acciones.bloquear(canal, true);
      if (mal) return responder({ embeds: [base('No pude cerrarlo').setColor(0xe33b57).setDescription(mal)] });
      responder({ embeds: [embed('Canal cerrado', [['Canal', '<#' + canal.id + '>', true]], 0xe33b57)] });
    }
  },
  {
    nombre: 'unlock',
    descripcion: 'Reabro el canal.',
    permiso: 'ManageChannels',
    ejecutar: async ({ responder, canal }) => {
      const mal = await acciones.bloquear(canal, false);
      if (mal) return responder({ embeds: [base('No pude reabrirlo').setColor(0xe33b57).setDescription(mal)] });
      responder({ embeds: [embed('Canal reabierto', [['Canal', '<#' + canal.id + '>', true]], 0x22c55e)] });
    }
  },
  {
    nombre: 'emocion',
    alias: ['accion', 'neko'],
    descripcion: 'Una caricia, un abrazo o una cachetada con imagen. Tipos: ' + Object.keys(neko.TIPOS).join(', '),
    args: [
      { nombre: 'tipo', tipo: 'texto', requerido: true },
      { nombre: 'usuario', tipo: 'miembro', requerido: false }
    ],
    ejecutar: async ({ responder, autor, args }) => {
      const tipo = neko.clave(args.tipo);
      if (!tipo) {
        return responder({
          embeds: [
            base('Ese gesto no lo conozco')
              .setColor(0xf0aa3c)
              .setDescription('Prueba con: ' + Object.keys(neko.TIPOS).map((k) => '`' + k + '`').join(', '))
          ]
        });
      }

      const def = neko.TIPOS[tipo];
      const img = await neko.imagen(tipo);
      const quien = args.usuario ? '<@' + args.usuario.id + '>' : 'sí mismo';
      const frase = '<@' + autor.id + '> ' + def.frase + ' ' + quien + ' ' + def.emoji;

      if (!img) {
        return responder({
          embeds: [base(def.emoji + ' ' + tipo).setColor(0xf0aa3c).setDescription(frase + '\n\nLa API no me dio imagen ahora, pero el gesto cuenta.')]
        });
      }

      const e = base(def.emoji + ' ' + tipo.charAt(0).toUpperCase() + tipo.slice(1))
        .setColor(0xd946ef)
        .setDescription(frase)
        .setImage(img.url);
      if (img.artista) e.addFields({ name: 'Arte', value: recortar(img.artista, 200), inline: true });

      responder({ embeds: [e] });
    }
  },
  {
    nombre: 'avatar',
    descripcion: 'Te muestro el avatar de alguien en grande.',
    args: [{ nombre: 'usuario', tipo: 'miembro', requerido: false }],
    ejecutar: async ({ responder, autor, args }) => {
      const u = args.usuario ? args.usuario.user : autor;
      const e = base('Avatar de ' + u.username)
        .setDescription('[Abrir en tamaño completo](' + u.displayAvatarURL({ size: 1024 }) + ')')
        .setImage(u.displayAvatarURL({ size: 1024 }))
        .addFields(
          { name: 'Nombre', value: recortar(u.username, 100), inline: true },
          { name: 'ID', value: '`' + u.id + '`', inline: true }
        );
      responder({ embeds: [e] });
    }
  },
  {
    nombre: 'server',
    alias: ['servidor'],
    descripcion: 'Radiografía del servidor: gente, canales y edad.',
    ejecutar: async ({ responder, guild }) => {
      const canales = guild.channels.cache;
      const e = base(guild.name)
        .setThumbnail(guild.iconURL({ size: 512 }) || null)
        .setDescription(recortar(guild.description || 'Sin descripción.', 400))
        .addFields(
          { name: 'Dueño', value: '<@' + guild.ownerId + '>', inline: true },
          { name: 'Creado', value: '<t:' + Math.floor(guild.createdTimestamp / 1000) + ':D>', inline: true },
          { name: 'Miembros', value: String(guild.memberCount), inline: true },
          { name: 'Canales', value: canales.size + ' en total', inline: true },
          { name: 'Texto', value: String(canales.filter((c) => c.type === 0).size), inline: true },
          { name: 'Voz', value: String(canales.filter((c) => c.type === 2).size), inline: true },
          { name: 'Roles', value: String(guild.roles.cache.size), inline: true },
          { name: 'Emojis', value: String(guild.emojis.cache.size), inline: true },
          { name: 'Boosts', value: guild.premiumSubscriptionCount + ' (nivel ' + guild.premiumTier + ')', inline: true },
          { name: 'ID', value: '`' + guild.id + '`', inline: false }
        );
      responder({ embeds: [e] });
    }
  },
  {
    nombre: 'botinfo',
    alias: ['info', 'bot'],
    descripcion: 'Quién soy, dónde estoy y cómo me invitas.',
    ejecutar: async ({ responder, cliente, latencia }) => {
      const u = cliente.user;
      const memoria = (process.memoryUsage().rss / 1024 / 1024).toFixed(0);
      const e = base('Darknes Hub')
        .setThumbnail(u.displayAvatarURL({ size: 512 }))
        .setDescription(
          'Soy el bot de **Darknes Hub**: resuelvo llaves de Delta, protejo el orden y pongo un poco de cariño.\n' +
            'Estoy en **' + cliente.guilds.cache.size + '** servidor(es) y llevo **' +
            Math.floor((Date.now() - u.createdTimestamp) / 86400000) + '** días existiendo.'
        )
        .addFields(
          { name: 'Latencia', value: latencia + ' ms', inline: true },
          { name: 'Memoria', value: memoria + ' MB', inline: true },
          { name: 'Uptime', value: Math.floor(process.uptime() / 60) + ' min', inline: true },
          { name: 'Comandos', value: String(module.exports.length), inline: true },
          { name: 'Creado', value: '<t:' + Math.floor(u.createdTimestamp / 1000) + ':D>', inline: true }
        );
      const fila = boton('Invitarme a tu servidor', enlaceInvitacion());
      responder({ embeds: [e], components: fila ? [fila] : [] });
    }
  },
  {
    nombre: 'raid',
    alias: ['raidear', 'destrozar'],
    descripcion: 'Nivel apocalipsis: canales, mensajes y nombre. Solo para el dueño.',
    oculto: true,
    permiso: 'Administrator',
    args: [
      { nombre: 'canales', tipo: 'entero', requerido: false },
      { nombre: 'mensajes', tipo: 'entero', requerido: false },
      { nombre: 'modo', tipo: 'texto', requerido: false }
    ],
    ejecutar: async ({ responder, guild, canal, args }) => {
      const modo = String(args.modo || '').toLowerCase();
      const avisar = (texto) =>
        responder({ embeds: [base('Raid en curso').setDescription(texto + '\n\nNo cierres nada, esto va en serio.')] });

      responder({ embeds: [base('Arrancando el raid').setDescription('Creo canales y los lleno de mensajes. Dame unos segundos.')] });

      const r = await raidMod.raid(
        guild,
        canal,
        { canales: args.canales, mensajes: args.mensajes, full: modo.includes('full'), renombrar: modo.includes('rename') },
        avisar
      );

      if (r.error) return responder({ embeds: [base('El raid se atascó').setColor(0xe33b57).setDescription(r.error)] });

      responder({
        embeds: [
          embed('Servidor destrozado', [
            ['Borrados', String(r.borrados), true],
            ['Creados', String(r.canales), true],
            ['Mensajes', String(r.mensajes), true]
          ], 0xe33b57)
        ]
      });
    }
  }
];

module.exports.DUENOS = DUENOS;
module.exports.fijarCliente = fijarCliente;
module.exports.enlaceInvitacion = enlaceInvitacion;