<!DOCTYPE html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />

        <link type="image/vnd.microsoft.icon" rel="shortcut icon" sizes="16x16" href="./favicon.ico" />

        <title>Web-Creation-Tool by Nolan</title>

        <link rel="stylesheet" href="base.min.css" type="text/css" />
        <script src="https://kit.fontawesome.com/f11db09261.js" crossorigin="anonymous"></script>
    </head>
    
    <body>
        <template id="preset-workspace-element-container-content">
            <div class="title-container">
                <h2>None</h2>
            </div><div class="transform-box">
                <div class="transform-anchor" data-transform-anchor="top-left">
                </div><div class="transform-anchor" data-transform-anchor="top-right">
                </div><div class="transform-anchor" data-transform-anchor="bottom-left">
                </div><div class="transform-anchor" data-transform-anchor="bottom-right"></div>
            </div>
        </template>

        <section id="main">
            <div id="workspace-container">
                <div id="workspace"></div>
            </div>

            <canvas id="dim-workspace" class="hidden"></canvas>

            <div id="workspace-actions">
                <ul id="workspace-details" class="vertical-list">
                    <li class="connect"><button><i class="far fa-circle"></i></button>
                    </li><li class="connect"><button><i class="fas fa-pen"></i></button>
                    </li><li><button id="trash-bin"><i class="far fa-trash-alt"></i></button>
                    </li>
                </ul>
                <div id="workspace-sidebar" class="closed">
                    <table class="workspace-sidebar-cont" cellpadding="0" cellspacing="0">
                        <thead>
                            <tr><td id="sidebar-title"><h2>Elements</h2></td></tr>
                        </thead>

                        <tbody>
                            <tr><td id="sidebar-content-cont">
                                <div class="grid-element" data-element-type="a">A</div>
                                <div class="grid-element" data-element-type="p">P</div>
                                <div class="grid-element" data-element-type="div">Div</div>
                                <div class="grid-element" data-element-type="section">Section</div>
                            </td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </section>

        <script src="./js/base.js" type="text/javascript"></script>
    </body>
</html>