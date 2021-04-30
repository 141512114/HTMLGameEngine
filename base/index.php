<!DOCTYPE html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />

        <link type="image/vnd.microsoft.icon" rel="shortcut icon" sizes="16x16" href="./favicon.ico" />

        <title>SelfCMS by Nolan</title>

        <link rel="stylesheet" href="base.min.css" type="text/css" />
    </head>
    
    <body>
        <section id="main">
            <div class="workspace-container">
                <div id="actionlist" class="main-div">
                    <ul class="header-main-ul">
                        <li class="header-main-li"><button onclick="selfCMS_showPreview()">Run</button>
                        </li>
                    </ul>
                </div>

                <div id="playground-container" class="main-div">
                    <div id="playground" style="scale: 1;"></div>
                    <div class="playground-ui not-clickable">
                        <div id="trash-bin" class="clickable">Trash bin</div>
                        <div class="zoom-tool clickable">
                            <div id="zoom-in">+</div><div id="zoom-out">-</div>
                        </div>
                    </div>
                </div>

                <div id="elementlist" class="main-div">
                    <ul class="header-main-ul-creator">
                        <li class="header-main-li-element"><button onclick="selfCMS_createElement(this)" element-type="p">P</button>
                        </li><li class="header-main-li-element"><button onclick="selfCMS_createElement(this)" element-type="a">A</button>
                        </li><li class="header-main-li-element"><button onclick="selfCMS_createElement(this)" element-type="div">Div</button>
                        </li><li class="header-main-li-element"><button onclick="selfCMS_createElement(this)" element-type="section">Section</button>
                        </li>
                    </ul>
                </div>
            </div>
            <div id="preview">No preview available ...</div>
        </section>

        <script src="./js/base.js" type="text/javascript"></script>
    </body>
</html>