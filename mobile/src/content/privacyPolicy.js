// Text of the privacy policy shown inside the app (HU-15). The public copy is web/privacidad.html
// (published on Cloudflare for the Avance 2). If the policy changes, edit BOTH files: the automated
// test "politica" fails when their texts are different.
// type: 'meta' (version line), 'h' (heading), 'p' (paragraph), 'li' (list item).
// part: { text, bold?, todo? }  todo = data the business still has to confirm.
export const PRIVACY_POLICY = [
  {
    "type": "meta",
    "parts": [
      {
        "text": "Versión 1.1 · vigente desde el 13/12/2026"
      }
    ]
  },
  {
    "type": "p",
    "parts": [
      {
        "text": "Marielisa Taller de Modas",
        "bold": true
      },
      {
        "text": " (Flores entre Malecón y General Barona, Babahoyo, Ecuador) es responsable de los datos personales que se guardan en Marielisa App. Esta política explica qué datos guardamos, para qué, quién los ve, cuánto tiempo los conservamos y cómo puedes pedir que se borren, conforme a la Ley Orgánica de Protección de Datos Personales del Ecuador."
      }
    ]
  },
  {
    "type": "h",
    "parts": [
      {
        "text": "Qué datos guardamos"
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "Del personal",
        "bold": true
      },
      {
        "text": " (administradora, vendedoras y encargada de inventario): nombre, correo, perfil, la fecha y la versión en que aceptó esta política, y quién registró cada venta y cada movimiento de stock."
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "De las clientas que crean una cuenta",
        "bold": true
      },
      {
        "text": " para comprar desde la app: nombre, correo, celular, la cédula solo si la escribe (es opcional, para facturar a su nombre), la dirección de envío, sus pedidos, las fotos de los comprobantes de transferencia que sube, la fecha y versión en que aceptó esta política y cuántas preguntas hace cada día al asistente de la app (para el límite diario)."
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "De las clientas que compran en la tienda o por redes",
        "bold": true
      },
      {
        "text": ", solo si la vendedora los escribe al registrar la venta: nombre y celular. Ambos son "
      },
      {
        "text": "opcionales",
        "bold": true
      },
      {
        "text": "."
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "Datos del negocio sin información personal: prendas, tallas, colores, precios, fotos de las prendas, stock y ventas."
      }
    ]
  },
  {
    "type": "p",
    "parts": [
      {
        "text": "No guardamos datos de tarjetas. El único medio de pago es la transferencia bancaria y la app no procesa pagos: solo guarda el comprobante que subes."
      }
    ]
  },
  {
    "type": "h",
    "parts": [
      {
        "text": "Para qué los usamos"
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "Registrar las ventas de todos los canales y mantener el inventario correcto."
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "Atender tus pedidos: verificar el pago, preparar y enviar las prendas o avisarte que están listas para retirar."
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "Contactar a la clienta sobre su compra, si dejó su celular."
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "Emitir la factura a tu nombre, solo si escribiste tu cédula."
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "Avisar cuando una venta parece repetida (se compara el canal, las prendas y, si existe, el celular)."
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "Saber quién hizo cada registro, para corregir errores."
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "Responder en el asistente de la app tus preguntas sobre las prendas, cómo comprar y tus pedidos."
      }
    ]
  },
  {
    "type": "p",
    "parts": [
      {
        "text": "No vendemos ni compartimos los datos con fines publicitarios."
      }
    ]
  },
  {
    "type": "h",
    "parts": [
      {
        "text": "Quién los ve"
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "Cada persona ve solo lo que su perfil necesita. Cada clienta ve únicamente sus propios pedidos y comprobantes. Los datos de las clientas, sus direcciones y comprobantes los ven únicamente la administradora y las vendedoras; la encargada de inventario no."
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "Los comprobantes se guardan en un almacenamiento privado: no tienen dirección pública y el personal los abre con enlaces que vencen a los pocos minutos."
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "El asistente del personal, con inteligencia artificial (Google Gemini), recibe solo cifras de stock y ventas. "
      },
      {
        "text": "Nunca recibe nombres ni celulares de clientas.",
        "bold": true
      },
      {
        "text": " Sus respuestas se marcan como \"Generado por IA\"."
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "El asistente de la clienta (también con Google Gemini) recibe solo el catálogo público (prendas, precios, tallas y colores, y si cada uno está \"Disponible\" o \"Agotada\", sin cantidades), las reglas de compra y los pedidos de la clienta que pregunta (número, estado, prendas y total). "
      },
      {
        "text": "Nunca recibe su nombre, cédula, correo, celular ni dirección, ni datos de otras clientas o de las ventas del negocio.",
        "bold": true
      },
      {
        "text": " Sus respuestas se marcan como \"Generado por IA\" y cada clienta tiene un límite de preguntas por día."
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "Proveedores que guardan o procesan los datos por cuenta del negocio: Supabase (base de datos, inicio de sesión y archivos) y Google (asistentes con IA; no recibe nombres, cédulas, correos, celulares ni direcciones). Expo entrega la app al teléfono (Expo Go) y Cloudflare publica esta página; ninguno de los dos recibe los datos que se guardan en la app."
      }
    ]
  },
  {
    "type": "h",
    "parts": [
      {
        "text": "Cuánto tiempo los guardamos"
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "Datos del personal: mientras trabaje en el negocio y hasta 1 año después."
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "Cuenta de clienta: mientras la tengas abierta. Al eliminarla se borran tus datos personales y comprobantes."
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "Nombre y celular de clientas en las ventas y pedidos: hasta 2 años desde la compra. Las ventas sin datos personales se conservan para la contabilidad del negocio."
      }
    ]
  },
  {
    "type": "h",
    "parts": [
      {
        "text": "Tus derechos y cómo pedir el borrado"
      }
    ]
  },
  {
    "type": "p",
    "parts": [
      {
        "text": "Si tienes cuenta, puedes eliminarla tú misma en "
      },
      {
        "text": "Cuenta → Eliminar mi cuenta",
        "bold": true
      },
      {
        "text": " (si no tienes un pedido pagado o enviado sin entregar): se borran tu nombre, cédula, correo, celular, direcciones y comprobantes, y tus compras quedan como \"Clienta eliminada\", sin datos personales."
      }
    ]
  },
  {
    "type": "p",
    "parts": [
      {
        "text": "También puedes pedir acceder a tus datos, corregirlos, eliminarlos u oponerte a su uso. Escríbenos por mensaje directo a "
      },
      {
        "text": "@marielisa.ec",
        "bold": true
      },
      {
        "text": " en Instagram indicando tu nombre y tu celular. Responderemos en un plazo máximo de 15 días. Si no estás conforme con la respuesta, puedes acudir a la Superintendencia de Protección de Datos Personales."
      }
    ]
  },
  {
    "type": "h",
    "parts": [
      {
        "text": "Cómo protegemos los datos"
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "Toda la comunicación usa conexión cifrada (HTTPS)."
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "El acceso depende del perfil y lo controla la base de datos, no solo la pantalla."
      }
    ]
  },
  {
    "type": "li",
    "parts": [
      {
        "text": "Las contraseñas las gestiona el servicio de inicio de sesión y nadie del negocio puede verlas."
      }
    ]
  },
  {
    "type": "h",
    "parts": [
      {
        "text": "Cambios"
      }
    ]
  },
  {
    "type": "p",
    "parts": [
      {
        "text": "Si cambiamos esta política, publicaremos la nueva versión aquí y pediremos aceptarla de nuevo al ingresar."
      }
    ]
  }
];
