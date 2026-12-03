import {sitePath} from './sitePaths';
const factory = 'https://www.becema.ru';
export const products = {
  auto: {
    name: 'БЦМ-110.1', description: 'Полуприцеп-цистерна для светлых нефтепродуктов',
    image: '/experience/tanker.png', node: [45, 35],
    fact: 'Полезная вместимость', value: '32 м³',
    source: factory + '/avtospetstekhnika/benzovozy/polupritsepy-cisterny/Product_25?lang=en-GB',
    link: 'Вся автоспецтехника', section: 'auto',
  },
  tech: {
    name: 'СМЦ-611Б', description: 'Пластинчатый конвейер',
    image: '/experience/conveyor.png', node: [46, 32],
    fact: 'Ширина настила', value: '400–1200 мм',
    source: factory + '/konveiery/konveiery-plastinchatye/konvejer-plastinchatyj-unifitsirovannyj-statsionarnyj-smts-611b',
    link: 'Всё технологическое оборудование', section: 'tech',
  },
};
export const directions = [
  {id:'auto', label:'Автоспецтехника'},
  {id:'road', label:'Дорожная и коммунальная техника', href:'/experience/catalog/road'},
  {id:'tech', label:'Технологическое оборудование'},
  {id:'frac', label:'Оборудование для ГРП', href:factory+'/hydraulicfracturing-oborudovanie'},
];
export const sections = {
  auto: {
    title:'Автоспецтехника', question:'Для какого груза нужна техника?',
    options:[['Светлые нефтепродукты',factory+'/benzovozy/polupritsepy-cisterny'],['Битум',factory+'/bitumovozy'],['Цемент',factory+'/cementovoz']],
    product:'auto', all:factory+'/avtospetstekhnika',
  },
  tech: {
    title:'Технологическое оборудование', question:'Для какого этапа производства?',
    options:[['Транспортирование',factory+'/konveiery'],['Загрузка',factory+'/zagruzochnoe-oborudovanie'],['Хранение',factory+'/tekhnologicheskoe-oborudovanie/oborudovanie-dlya-khraneniya-sypuchikh-materialov']],
    product:'tech', all:factory+'/tekhnologicheskoe-oborudovanie',
  },
  road: {
    title:'Дорожная и коммунальная техника', question:'Какую работу предстоит выполнить?',
    options:[['Ямочный ремонт',factory+'/dorozhno-stroitelnaya-tekhnika/yamochnyi-remont-asfaltobetonnogo-pokrytiya'],['Отсыпка обочин',factory+'/dorozhno-stroitelnaya-tekhnika/otsypka-obochin'],['Уборка улиц',factory+'/dorozhno-stroitelnaya-tekhnika/podmetalno-vakumnye-mashiny']],
    all:factory+'/dorozhno-stroitelnaya-tekhnika',
  },
};

for(const product of Object.values(products))product.image=sitePath(product.image);
