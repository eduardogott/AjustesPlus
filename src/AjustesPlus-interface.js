/**
 * AjustesPlus — interface
 *
 * - Botão "Ajustar" ao lado de "Mostrar alterações" (editor clássico), na barra do
 *   WikiEditor e no menu "Mais" (também com o editor visual aberto).
 * - Nada acontece sem o clique: o botão roda os ajustes ligados nas preferências,
 *   troca o texto do editor e mostra o painel com o que mudou e o que foi sinalizado.
 * - No painel: desmarcar um ajuste e "Reaplicar" refaz tudo a partir do texto
 *   original sem ele; "Desfazer tudo" volta ao texto de antes; "Ir" seleciona o
 *   trecho no editor.
 * - Com o editor visual (ou o de 2017), o texto ajustado abre na tela "Mostrar
 *   alterações" do editor clássico, para conferir e gravar ali — técnica adaptada
 *   do Ajustes.js de Dbastro e Luizdl.
 */
( function () {
'use strict';

var AP = window.ajustesplus,
	msg = AP.msg;

/* ---------- preferências ---------- */

var CHAVE_PREFS = 'userjs-ajustesplus';
var CAMPOS_PREFS = [ 'desligados', 'verificador', 'pedirCaptura', 'formatoMarcas', 'limiteEsboco', 'limiteConsultas', 'diasCaptura' ];

AP.lerPreferencias = function () {
	var bruto = null;

	try {
		bruto = mw.user.options.get( CHAVE_PREFS ) || mw.storage.get( CHAVE_PREFS );
		return bruto ? JSON.parse( bruto ) : {};
	} catch ( e ) {
		return {};
	}
};

AP.gravarPreferencias = function ( prefs ) {
	var json = JSON.stringify( prefs );

	try {
		mw.storage.set( CHAVE_PREFS, json );
	} catch ( e ) {}
	if ( mw.user.isAnon() ) {
		return Promise.resolve();
	}
	mw.user.options.set( CHAVE_PREFS, json );
	return Promise.resolve( new mw.Api().saveOption( CHAVE_PREFS, json ) ).catch( function () {} );
};

/** Padrões < ajustesplusConfig (common.js) < preferências gravadas pelo painel */
AP.aplicarPreferencias = function () {
	var prefs = AP.lerPreferencias();

	AP.config = AP.estender( {}, AP.padroes, window.ajustesplusConfig || {} );
	CAMPOS_PREFS.forEach( function ( k ) {
		if ( prefs[ k ] !== undefined ) {
			AP.config[ k ] = prefs[ k ];
		}
	} );
};

/* ---------- editores ---------- */

function editorVisualAtivo() {
	return !!( window.ve && ve.init && ve.init.target && ve.init.target.getSurface && ve.init.target.getSurface() &&
		$( 'html' ).hasClass( 've-activated' ) );
}

/**
 * Adaptador do editor em uso:
 *   obter() → Promise<texto>, definir( texto ) (só no clássico), resumo() / resumo( texto ),
 *   selecionar( inicio, fim ), mostrarAlteracoes(), tipo: 'classico' | 'visual'
 */
AP.editor = function () {
	var $t = $( '#wpTextbox1' );

	if ( editorVisualAtivo() ) {
		var alvo = ve.init.target,
			sup = alvo.getSurface(),
			resumoVisual = '';

		return {
			tipo: 'visual',
			obter: function () {
				if ( sup.getMode() === 'source' ) {
					return Promise.resolve( sup.getModel().getDocument().data.getSourceText() );
				}
				return Promise.resolve( alvo.getWikitextFragment( sup.getModel().getDocument(), true ) );
			},
			resumo: function ( v ) {
				if ( v === undefined ) {
					return resumoVisual || alvo.editSummaryValue || '';
				}
				resumoVisual = v;
			},
			selecionar: function () {},
			definir: null
		};
	}
	if ( !$t.length ) {
		return null;
	}
	function $resumo() {
		return $( '#wpSummary' ).length ? $( '#wpSummary' ) : $( 'input[name="wpSummary"]' );
	}
	return {
		tipo: 'classico',
		obter: function () {
			return Promise.resolve( $t.textSelection( 'getContents' ) );
		},
		definir: function ( texto ) {
			$t.textSelection( 'setContents', texto );
			$t.trigger( 'input' ).trigger( 'change' );
		},
		resumo: function ( v ) {
			if ( v === undefined ) {
				return $resumo().val() || '';
			}
			$resumo().val( v ).trigger( 'change' );
		},
		selecionar: function ( inicio, fim ) {
			$t.trigger( 'focus' );
			$t.textSelection( 'setSelection', { start: inicio, end: fim } );
			$t.textSelection( 'scrollToCaretPosition' );
		},
		mostrarAlteracoes: function () {
			var $b = $( '#wpDiff' );

			if ( $b.length ) {
				$b.trigger( 'click' );
			}
		}
	};
};

/**
 * Abre o texto na tela "Mostrar alterações" do editor clássico (para o editor
 * visual): um formulário com o texto ajustado enviado para action=submit.
 */
AP.abrirNoEditorClassico = function ( texto, resumo ) {
	var campos = {
			wpTextbox1: texto,
			wpSummary: resumo || '',
			wpDiff: '1',
			wpStarttime: new Date().toISOString().replace( /\D/g, '' ).slice( 0, 14 ),
			wpEdittime: '',
			editRevId: mw.config.get( 'wgCurRevisionId' ),
			parentRevId: mw.config.get( 'wgCurRevisionId' ),
			baseRevId: mw.config.get( 'wgCurRevisionId' ),
			wpEditToken: mw.user.tokens.get( 'csrfToken' ),
			wpUltimateParam: '1',
			model: 'wikitext',
			format: 'text/x-wiki',
			mode: 'diff'
		},
		$f = $( '<form>' ).attr( {
			method: 'post',
			action: mw.util.getUrl( mw.config.get( 'wgPageName' ), { action: 'submit' } )
		} ).hide();

	Object.keys( campos ).forEach( function ( k ) {
		$( k === 'wpTextbox1' ? '<textarea>' : '<input>' ).attr( 'name', k ).val( campos[ k ] ).appendTo( $f );
	} );
	$f.appendTo( document.body );
	window.onbeforeunload = null;
	$( window ).off( 'beforeunload' );
	$f.trigger( 'submit' );
};

/* ---------- painel ---------- */

var estado = null; // { editor, original, resumoOriginal, resultado, $dlg }

function rotulo( id ) {
	return msg( 'ajuste-' + id );
}

function botaoIr( trecho ) {
	return $( '<button type="button" class="ap-ir">' ).text( msg( 'ap-ir' ) ).attr( 'title', msg( 'ap-ir-titulo' ) ).on( 'click', function () {
		if ( !estado || !estado.editor || estado.editor.tipo !== 'classico' ) {
			return;
		}
		estado.editor.obter().then( function ( texto ) {
			var t = String( trecho || '' ),
				i = t ? texto.indexOf( t ) : -1;

			if ( i === -1 && t.length > 40 ) {
				t = t.slice( 0, 40 );
				i = texto.indexOf( t );
			}
			if ( i !== -1 ) {
				estado.editor.selecionar( i, i + t.length );
			} else {
				mw.notify( msg( 'ap-trecho-nao-achado' ), { type: 'warn' } );
			}
		} );
	} );
}

function ligacaoUrl( url ) {
	return /^https?:\/\//.test( url || '' ) ? $( '<a target="_blank" rel="noopener noreferrer">' ).attr( 'href', url ).text( AP.resumirTrecho( url, 70 ) ) : null;
}

/** Wikitexto curto da mensagem → HTML seguro ([[ligação|texto]] e [url texto]) */
function mensagemHtml( m ) {
	return AP.escaparHtml( m )
		.replace( /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, function ( x, alvo, txt ) {
			return '<a target="_blank" href="' + AP.escaparHtml( mw.util.getUrl( alvo.replace( /&amp;/g, '&' ) ) ) + '">' + ( txt || alvo ) + '</a>';
		} )
		.replace( /\[(https?:\/\/[^\s\]]+)\s+([^\]]+)\]/g, '<a target="_blank" rel="noopener noreferrer" href="$1">$2</a>' );
}
AP.mensagemHtml = mensagemHtml;

function desenharResultado( r ) {
	var $c = $( '<div class="ap-resultado">' ),
		contagem = AP.contar( r ),
		ids = AP.ajustes.filter( function ( a ) {
			return contagem[ a.id ] || r.desligados.indexOf( a.id ) !== -1 && estado.desmarcados[ a.id ];
		} ),
		total = r.alteracoes.length;

	$c.append( $( '<p class="ap-sumario">' ).text( total || r.sinais.length ?
		msg( 'ap-sumario', total, r.sinais.length, ( r.duracao / 1000 ).toFixed( 1 ) ) : msg( 'ap-nada' ) ) );

	if ( ids.length ) {
		var $lista = $( '<ul class="ap-ajustes">' );

		$c.append( $( '<h3>' ).text( msg( 'ap-feitos' ) ) );
		ids.forEach( function ( a ) {
			var $li = $( '<li>' ),
				$cb = $( '<input type="checkbox">' ).prop( 'checked', !estado.desmarcados[ a.id ] ).attr( 'data-ajuste', a.id ),
				itens = r.alteracoes.filter( function ( x ) {
					return x.ajuste === a.id;
				} ),
				$det = $( '<ol class="ap-detalhes">' ).hide();

			$cb.on( 'change', function () {
				estado.desmarcados[ a.id ] = !this.checked;
				atualizarBotoes();
			} );
			itens.slice( 0, 200 ).forEach( function ( x ) {
				var $i = $( '<li>' );

				$i.append( $( '<del>' ).text( AP.resumirTrecho( x.antes, 160 ) ) );
				if ( x.depois ) {
					$i.append( ' → ', $( '<ins>' ).text( AP.resumirTrecho( x.depois, 160 ) ) );
				}
				if ( x.detalhe ) {
					$i.append( ' ', $( '<span class="ap-detalhe">' ).text( '(' + x.detalhe + ')' ) );
				}
				if ( x.depois ) {
					$i.append( ' ', botaoIr( x.depois ) );
				}
				$det.append( $i );
			} );
			$li.append(
				$( '<label>' ).append( $cb, ' ', $( '<strong>' ).text( rotulo( a.id ) ), ' ', $( '<span class="ap-n">' ).text( itens.length ? '(' + itens.length + ')' : msg( 'ap-desmarcado' ) ) ),
				itens.length ? $( '<button type="button" class="ap-ver">' ).text( msg( 'ap-ver' ) ).on( 'click', function () {
					$det.toggle();
				} ) : null,
				$det
			);
			$lista.append( $li );
		} );
		$c.append( $lista );
	}
	if ( r.sinais.length ) {
		var $s = $( '<ul class="ap-sinais">' );

		$c.append( $( '<h3>' ).text( msg( 'ap-sinalizacoes' ) ) );
		r.sinais.forEach( function ( s ) {
			var $li = $( '<li>' ).append(
				$( '<span class="ap-etiqueta">' ).text( rotulo( s.ajuste ) ), ' ',
				$( '<span>' ).html( mensagemHtml( s.mensagem ) )
			);

			if ( s.url && s.mensagem.indexOf( s.url ) === -1 ) {
				$li.append( ' ', ligacaoUrl( s.url ) );
			}
			if ( s.urls ) {
				$li.append( ' ', $( '<span class="ap-detalhe">' ).text( s.urls.slice( 0, 5 ).join( ' · ' ) + ( s.urls.length > 5 ? ' …' : '' ) ) );
			}
			if ( s.trecho ) {
				$li.append( ' ', botaoIr( s.trecho ) );
			}
			if ( s.acao === 'inserir-imagem' && estado.editor.tipo === 'classico' ) {
				$li.append( ' ', $( '<button type="button" class="ap-acao">' ).text( s.rotuloAcao ).on( 'click', function () {
					var $b = $( this );

					estado.editor.obter().then( function ( texto ) {
						var novo = AP.inserirImagemNaInfocaixa( texto, s.arquivo );

						if ( novo !== texto ) {
							estado.editor.definir( novo );
							estado.resultado.alteracoes.push( { ajuste: 'imagem-wikidata', antes: '', depois: s.arquivo, detalhe: '' } );
							estado.editor.resumo( AP.juntarResumo( estado.editor.resumo(), AP.resumo( estado.resultado ) ) );
							$b.prop( 'disabled', true ).text( msg( 'ap-feito' ) );
						}
					} );
				} ) );
			}
			$s.append( $li );
		} );
		$c.append( $s );
	}
	if ( r.avisos.length ) {
		var $a = $( '<ul class="ap-avisos">' );

		$c.append( $( '<h3>' ).text( msg( 'ap-avisos' ) ) );
		r.avisos.forEach( function ( x ) {
			$a.append( $( '<li>' ).append( $( '<span class="ap-etiqueta">' ).text( rotulo( x.ajuste ) ), ' ', $( '<span>' ).text( x.mensagem ) ) );
		} );
		$c.append( $a );
	}
	if ( estado.editor.tipo === 'visual' && total ) {
		$c.append( $( '<p class="ap-nota">' ).text( msg( 'ap-nota-visual' ) ) );
	}
	$c.append( $( '<p class="ap-creditos">' ).html( mensagemHtml( msg( 'ap-creditos', AP.version, AP.config.paginaDoc ) ) ) );
	return $c;
}

function atualizarBotoes() {
	if ( !estado || !estado.$dlg ) {
		return;
	}
	var algum = Object.keys( estado.desmarcados ).some( function ( k ) {
			return estado.desmarcados[ k ];
		} ),
		$p = estado.$dlg.closest( '.ui-dialog' );

	$p.find( '.ap-b-reaplicar' ).prop( 'disabled', !algum && !estado.reaplicado );
}

function mostrarProgresso( texto ) {
	if ( estado && estado.$dlg ) {
		estado.$dlg.find( '.ap-progresso' ).text( texto );
	}
}

function executarEMostrar() {
	var desligados = ( AP.config.desligados || [] ).concat( Object.keys( estado.desmarcados ).filter( function ( k ) {
		return estado.desmarcados[ k ];
	} ) );

	estado.$dlg.empty().append( $( '<p class="ap-progresso">' ).text( msg( 'ap-trabalhando' ) ) );
	estado.$dlg.closest( '.ui-dialog' ).find( '.ui-dialog-buttonpane button' ).prop( 'disabled', true );

	return AP.executar( estado.original, {
		titulo: mw.config.get( 'wgPageName' ).replace( /_/g, ' ' ),
		itemWikidata: mw.config.get( 'wgWikibaseItemId' ) || undefined,
		desligados: desligados,
		progresso: mostrarProgresso
	} ).then( function ( r ) {
		estado.resultado = r;
		if ( estado.editor.tipo === 'classico' ) {
			estado.editor.definir( r.texto );
			estado.editor.resumo( AP.juntarResumo( estado.resumoOriginal, AP.resumo( r ) ) );
		}
		estado.$dlg.empty().append( desenharResultado( r ) );
		estado.$dlg.closest( '.ui-dialog' ).find( '.ui-dialog-buttonpane button' ).prop( 'disabled', false );
		estado.$dlg.closest( '.ui-dialog' ).find( '.ap-b-abrir' ).toggle( estado.editor.tipo === 'visual' && r.texto !== r.original );
		estado.$dlg.closest( '.ui-dialog' ).find( '.ap-b-diff' ).toggle( estado.editor.tipo === 'classico' && r.texto !== r.original );
		estado.$dlg.closest( '.ui-dialog' ).find( '.ap-b-desfazer' ).toggle( estado.editor.tipo === 'classico' );
		atualizarBotoes();
		$( document ).trigger( 'ajustesplus.feito', [ r ] );
		return r;
	}, function ( e ) {
		estado.$dlg.empty().append( $( '<p class="error">' ).text( msg( 'ap-erro', String( e && e.message || e ) ) ) );
		estado.$dlg.closest( '.ui-dialog' ).find( '.ui-dialog-buttonpane button' ).prop( 'disabled', false );
	} );
}

/** O botão "Ajustar": lê o texto, roda os ajustes e abre o painel */
AP.ajustar = function () {
	var editor = AP.editor();

	if ( !editor ) {
		mw.notify( msg( 'ap-sem-editor' ), { type: 'error' } );
		return Promise.resolve( null );
	}
	if ( estado && estado.$dlg ) {
		estado.$dlg.dialog( 'close' );
	}
	AP.aplicarPreferencias();
	return editor.obter().then( function ( texto ) {
		estado = {
			editor: editor,
			original: texto,
			resumoOriginal: editor.resumo(),
			desmarcados: {},
			$dlg: $( '<div class="ap-painel">' )
		};
		estado.$dlg.dialog( {
			title: msg( 'ap-titulo' ),
			width: Math.min( 760, $( window ).width() - 20 ),
			maxHeight: Math.max( 300, $( window ).height() - 80 ),
			dialogClass: 'ap-dialogo',
			close: function () {
				$( this ).dialog( 'destroy' ).remove();
				if ( estado && estado.$dlg && estado.$dlg[ 0 ] === this ) {
					estado.$dlg = null;
				}
			},
			buttons: [
				{ text: msg( 'ap-b-diff' ), 'class': 'ap-b-diff', click: function () {
					estado.editor.mostrarAlteracoes();
				} },
				{ text: msg( 'ap-b-abrir' ), 'class': 'ap-b-abrir', click: function () {
					AP.abrirNoEditorClassico( estado.resultado.texto, AP.juntarResumo( estado.resumoOriginal, AP.resumo( estado.resultado ) ) );
				} },
				{ text: msg( 'ap-b-reaplicar' ), 'class': 'ap-b-reaplicar', click: function () {
					estado.reaplicado = true;
					executarEMostrar();
				} },
				{ text: msg( 'ap-b-desfazer' ), 'class': 'ap-b-desfazer', click: function () {
					estado.editor.definir( estado.original );
					estado.editor.resumo( estado.resumoOriginal );
					$( this ).dialog( 'close' );
					mw.notify( msg( 'ap-desfeito' ) );
				} },
				{ text: msg( 'ap-b-preferencias' ), 'class': 'ap-b-preferencias', click: AP.abrirPreferencias },
				{ text: msg( 'ap-b-fechar' ), 'class': 'ap-b-fechar', click: function () {
					$( this ).dialog( 'close' );
				} }
			]
		} );
		return executarEMostrar();
	} );
};

/* ---------- preferências (diálogo) ---------- */

AP.abrirPreferencias = function () {
	AP.aplicarPreferencias();

	var prefs = AP.lerPreferencias(),
		desligados = AP.config.desligados || [],
		$d = $( '<div class="ap-prefs">' );

	AP.GRUPOS.forEach( function ( g ) {
		var lista = AP.ajustes.filter( function ( a ) {
			return a.grupo === g;
		} );

		if ( !lista.length ) {
			return;
		}
		var $fs = $( '<fieldset>' ).append( $( '<legend>' ).text( msg( 'grupo-' + g ) ) );

		lista.forEach( function ( a ) {
			$fs.append( $( '<label class="ap-pref">' ).append(
				$( '<input type="checkbox" name="ajuste">' ).val( a.id ).prop( 'checked', desligados.indexOf( a.id ) === -1 ),
				' ', $( '<strong>' ).text( rotulo( a.id ) ),
				a.tipo === 'sinal' ? $( '<span class="ap-tipo">' ).text( ' ' + msg( 'ap-so-sinaliza' ) ) : null,
				a.rede ? $( '<span class="ap-tipo">' ).text( ' ' + msg( 'ap-usa-rede' ) ) : null,
				$( '<br>' ), $( '<small>' ).text( msg( 'ajuste-' + a.id + '-desc' ) )
			) );
		} );
		$d.append( $fs );
	} );

	var $outros = $( '<fieldset>' ).append( $( '<legend>' ).text( msg( 'pref-outras' ) ) );

	$outros.append(
		$( '<label class="ap-pref">' ).append( $( '<input type="checkbox" name="pedirCaptura">' ).prop( 'checked', !!AP.config.pedirCaptura ), ' ', msg( 'pref-pedir-captura' ) ),
		$( '<label class="ap-pref">' ).append( msg( 'pref-formato-marcas' ), ' ', $( '<select name="formatoMarcas">' ).append(
			$( '<option value="multiplos">' ).text( '{{Múltiplos problemas}}' ),
			$( '<option value="multitag">' ).text( '{{Multitag}}' )
		).val( AP.config.formatoMarcas ) ),
		$( '<label class="ap-pref">' ).append( msg( 'pref-limite-esboco' ), ' ', $( '<input type="number" name="limiteEsboco" min="500" step="500">' ).val( AP.config.limiteEsboco ) ),
		$( '<label class="ap-pref">' ).append( msg( 'pref-limite-consultas' ), ' ', $( '<input type="number" name="limiteConsultas" min="0" step="10">' ).val( AP.config.limiteConsultas ) ),
		$( '<label class="ap-pref">' ).append( msg( 'pref-dias-captura' ), ' ', $( '<input type="number" name="diasCaptura" min="1" step="30">' ).val( AP.config.diasCaptura ) ),
		$( '<label class="ap-pref">' ).append( msg( 'pref-verificador' ), $( '<br>' ),
			$( '<input type="url" name="verificador" class="ap-largo" placeholder="https://ajustesplus-ptwiki.toolforge.org">' ).val( AP.config.verificador ),
			$( '<br>' ), $( '<small>' ).html( mensagemHtml( msg( 'pref-verificador-desc' ) ) ) )
	);
	$d.append( $outros );

	$d.dialog( {
		title: msg( 'pref-titulo' ),
		width: Math.min( 640, $( window ).width() - 20 ),
		maxHeight: Math.max( 300, $( window ).height() - 80 ),
		dialogClass: 'ap-dialogo',
		close: function () {
			$( this ).dialog( 'destroy' ).remove();
		},
		buttons: [
			{ text: msg( 'pref-gravar' ), click: function () {
				var novo = AP.estender( {}, prefs, {
						desligados: $d.find( 'input[name="ajuste"]' ).filter( function () {
							return !this.checked;
						} ).map( function () {
							return this.value;
						} ).get(),
						pedirCaptura: $d.find( 'input[name="pedirCaptura"]' ).prop( 'checked' ),
						formatoMarcas: $d.find( 'select[name="formatoMarcas"]' ).val(),
						limiteEsboco: +$d.find( 'input[name="limiteEsboco"]' ).val() || AP.padroes.limiteEsboco,
						limiteConsultas: Math.max( 0, +$d.find( 'input[name="limiteConsultas"]' ).val() || 0 ),
						diasCaptura: +$d.find( 'input[name="diasCaptura"]' ).val() || AP.padroes.diasCaptura,
						verificador: String( $d.find( 'input[name="verificador"]' ).val() || '' ).trim()
					} ),
					$dlg = $( this );

				if ( novo.verificador && !/^https:\/\/[^\s/]+\.[^\s]+$/.test( novo.verificador ) ) {
					mw.notify( msg( 'pref-verificador-invalido' ), { type: 'error' } );
					return;
				}
				AP.gravarPreferencias( novo ).then( function () {
					AP.aplicarPreferencias();
					mw.notify( msg( 'pref-gravadas' ) );
					$dlg.dialog( 'close' );
				} );
			} },
			{ text: msg( 'pref-padrao' ), click: function () {
				var $dlg = $( this );

				AP.gravarPreferencias( {} ).then( function () {
					AP.aplicarPreferencias();
					mw.notify( msg( 'pref-gravadas' ) );
					$dlg.dialog( 'close' );
				} );
			} },
			{ text: msg( 'ap-b-fechar' ), click: function () {
				$( this ).dialog( 'close' );
			} }
		]
	} );
};

/* ---------- botões ---------- */

function botaoNoFormulario() {
	if ( $( '#ap-ajustar' ).length || !$( '#wpTextbox1' ).length ) {
		return;
	}
	var $ancora = $( '#wpDiffWidget' ).length ? $( '#wpDiffWidget' ) : $( '#wpDiff' );

	if ( !$ancora.length ) {
		return;
	}
	var $b;

	if ( window.OO && OO.ui && OO.ui.ButtonWidget && $( '#wpDiffWidget' ).length ) {
		$b = new OO.ui.ButtonWidget( { label: msg( 'ap-botao' ), title: msg( 'ap-botao-titulo' ), icon: 'wand', id: 'ap-ajustar', accessKey: 'j' } );
		$b.on( 'click', AP.ajustar );
		$ancora.after( $b.$element );
		$b.$element.before( ' ' );
	} else {
		$ancora.after( $( '<input type="button" id="ap-ajustar" class="mw-ui-button">' ).val( msg( 'ap-botao' ) ).attr( 'title', msg( 'ap-botao-titulo' ) ).on( 'click', AP.ajustar ) ).after( ' ' );
	}
}

function botaoNaBarra() {
	mw.hook( 'wikiEditor.toolbarReady' ).add( function ( $textarea ) {
		if ( $textarea.attr( 'id' ) !== 'wpTextbox1' ) {
			return;
		}
		$textarea.wikiEditor( 'addToToolbar', {
			section: 'main',
			groups: {
				ajustesplus: {
					tools: {
						ajustar: {
							label: msg( 'ap-botao' ),
							type: 'button',
							oouiIcon: 'wand',
							action: { type: 'callback', execute: function () {
								AP.ajustar();
							} }
						}
					}
				}
			}
		} );
	} );
}

AP.iniciar = function () {
	AP.aplicarPreferencias();
	if ( AP.config.paginaVeiculos && AP.rede.texto ) {
		AP.rede.texto( AP.config.paginaVeiculos ).then( function ( t ) {
			AP.acrescentarVeiculos( JSON.parse( t ) );
		} ).catch( function () {} );
	}
	if ( /^(?:edit|submit)$/.test( mw.config.get( 'wgAction' ) ) ) {
		botaoNoFormulario();
		botaoNaBarra();
		// Vindo do menu "Ajustar" na leitura: roda assim que o editor carrega
		if ( mw.util.getParamValue( 'ajustesplus' ) === '1' && $( '#wpTextbox1' ).length && !AP._autoExecutado ) {
			AP._autoExecutado = true;
			setTimeout( AP.ajustar, 300 );
		}
	}
};

AP.iniciar();

}() );
