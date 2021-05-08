<!DOCTYPE html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />

        <link type="image/vnd.microsoft.icon" rel="shortcut icon" sizes="16x16" href="./favicon.ico" />

        <title>SelfCMS by Nolan</title>

        <link rel="stylesheet" href="base.min.css" type="text/css" />
        <script src="https://kit.fontawesome.com/f11db09261.js" crossorigin="anonymous"></script>
    </head>
    
    <body>
        <section id="main">
            <div id="workspace-container">
                <div id="workspace"></div>
            </div>

            <canvas id="dim-workspace" class="hidden"></canvas>

            <div id="workspace-actions">
                <ul id="workspace-details" class="vertical-list">
                    <li><button onclick="selfCMS_toggleSidebar()"><i class="far fa-circle"></i></button>
                    </li><li><button onclick="selfCMS_toggleSidebar()"><i class="fas fa-pen"></i></button>
                    </li><li><button id="trash-bin" onclick="selfCMS_toggleSidebar()"><i class="far fa-trash-alt"></i></button>
                    </li>
                </ul>
                <div id="workspace-sidebar" class="closed"></div>
            </div>
        </section>

        <script src="./js/base.js" type="text/javascript"></script>
    </body>
</html>